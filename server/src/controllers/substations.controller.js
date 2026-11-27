// Lists substations together with the number of assets at each site.
import { prisma } from "../lib/prisma.js";

export async function listSubstations(req, res) {
  const substations = await prisma.substation.findMany({
    include: { _count: { select: { assets: true } } },
  });

  res.json(substations);
}
