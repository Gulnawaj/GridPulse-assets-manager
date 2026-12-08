// Handles asset records, maintenance logs, and their calculated risk details.
import { prisma } from "../lib/prisma.js";
import { clearResponseCache } from "../lib/responseCache.js";
import { scoreAsset } from "../services/scoring.service.js";
import { buildReasoning } from "../services/reasoning.service.js";

const latestMaintenanceLog = {
  orderBy: { date: "desc" },
  take: 1,
  select: { date: true },
};
const assetListSelect = {
  id: true,
  name: true,
  type: true,
  substationId: true,
  installDate: true,
  expectedLifeYears: true,
  condition: true,
  criticality: true,
  customersServed: true,
  hasBackup: true,
  replacementCost: true,
  manufacturer: true,
  substation: { select: { name: true } },
  maintenanceLogs: latestMaintenanceLog,
};
const assetDetailInclude = {
  substation: true,
  maintenanceLogs: { orderBy: { date: "desc" } },
};

const enriched = (assets) => {
  const scoredAssets = assets.map((asset) => ({
    asset,
    score: scoreAsset(asset),
  }));
  const highestRiskFirst = scoredAssets.sort(
    (left, right) => right.score.riskScore - left.score.riskScore,
  );

  return highestRiskFirst.map(({ asset, score }, index) => ({
    ...asset,
    score,
    reasoning: buildReasoning(asset, score, index + 1),
  }));
};

export async function listAssets(req, res) {
  const { search, type, condition, substationId } = req.query;
  const where = {
    ...(type && { type }),
    ...(condition && { condition }),
    ...(substationId && { substationId }),
    ...(search && { name: { contains: search, mode: "insensitive" } }),
  };
  const assets = await prisma.asset.findMany({
    where,
    select: assetListSelect,
  });

  res.json(enriched(assets));
}

export async function getAsset(req, res) {
  const [asset, allAssets] = await Promise.all([
    prisma.asset.findUnique({
      where: { id: req.params.id },
      include: assetDetailInclude,
    }),
    prisma.asset.findMany({ select: assetListSelect }),
  ]);

  if (!asset) {
    return res.status(404).json({ error: { message: "Asset not found" } });
  }

  const ranked = enriched(allAssets);
  const rank = ranked.findIndex((item) => item.id === asset.id) + 1;
  const score = scoreAsset(asset);
  const reasoning = buildReasoning(asset, score, rank);

  res.json({ ...asset, score, rank, totalAssets: ranked.length, reasoning });
}

export async function createAsset(req, res) {
  const {
    name,
    type,
    substationId,
    installDate,
    expectedLifeYears,
    condition,
    criticality,
    customersServed,
    hasBackup,
    replacementCost,
    manufacturer,
  } = req.body;

  const assetData = {
    name,
    type,
    substationId,
    installDate: new Date(installDate),
    expectedLifeYears: Number(expectedLifeYears),
    condition,
    criticality,
    customersServed: Number(customersServed),
    hasBackup: Boolean(hasBackup),
    replacementCost: Number(String(replacementCost).replace(/,/g, "")),
    manufacturer,
  };

  const asset = await prisma.asset.create({
    data: assetData,
    include: assetDetailInclude,
  });

  clearResponseCache();
  res.status(201).json(asset);
}

export async function updateAsset(req, res) {
  try {
    const data = {
      ...req.body,
      ...(req.body.installDate && {
        installDate: new Date(req.body.installDate),
      }),
    };
    const asset = await prisma.asset.update({
      where: { id: req.params.id },
      data,
      include: assetDetailInclude,
    });

    clearResponseCache();
    res.json(asset);
  } catch {
    return res.status(404).json({ error: { message: "Asset not found" } });
  }
}

export async function deleteAsset(req, res) {
  try {
    await prisma.asset.delete({ where: { id: req.params.id } });
    clearResponseCache();
    res.status(204).end();
  } catch {
    return res.status(404).json({ error: { message: "Asset not found" } });
  }
}

export async function addMaintenance(req, res) {
  const { conditionAfter, ...data } = req.body;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({
        where: { id: req.params.id },
        select: { installDate: true },
      });
      if (!asset) throw new Error("NOT_FOUND");
      if (new Date(data.date) < asset.installDate) {
        const error = new Error("Maintenance date cannot be before the asset install date");
        error.code = "INVALID_DATE";
        throw error;
      }
      const maintenanceData = {
        ...data,
        assetId: req.params.id,
        date: new Date(data.date),
      };
      const log = await tx.maintenanceLog.create({ data: maintenanceData });

      if (conditionAfter) {
        await tx.asset.update({
          where: { id: req.params.id },
          data: { condition: conditionAfter },
        });
      }

      return log;
    });

    clearResponseCache();
    res.status(201).json(result);
  } catch (error) {
    if (error.code === "INVALID_DATE") {
      return res.status(400).json({ error: { message: error.message } });
    }
    res.status(404).json({ error: { message: "Asset not found" } });
  }
}
