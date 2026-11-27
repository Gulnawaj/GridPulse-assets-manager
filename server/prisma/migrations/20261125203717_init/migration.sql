-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('POWER_TRANSFORMER', 'CIRCUIT_BREAKER', 'SWITCHGEAR', 'SURGE_ARRESTER', 'PROTECTION_RELAY', 'STATION_BATTERY');

-- CreateEnum
CREATE TYPE "Condition" AS ENUM ('GOOD', 'FAIR', 'POOR', 'CRITICAL');

-- CreateEnum
CREATE TYPE "Criticality" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('INSPECTION', 'REPAIR', 'OVERHAUL', 'TESTING');

-- CreateTable
CREATE TABLE "Substation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "voltageLevelKv" INTEGER NOT NULL,

    CONSTRAINT "Substation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AssetType" NOT NULL,
    "substationId" TEXT NOT NULL,
    "installDate" TIMESTAMP(3) NOT NULL,
    "expectedLifeYears" INTEGER NOT NULL,
    "condition" "Condition" NOT NULL,
    "criticality" "Criticality" NOT NULL,
    "customersServed" INTEGER NOT NULL,
    "hasBackup" BOOLEAN NOT NULL,
    "replacementCost" INTEGER NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaintenanceLog" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "MaintenanceType" NOT NULL,
    "notes" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "conditionAfter" "Condition",

    CONSTRAINT "MaintenanceLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Substation_name_key" ON "Substation"("name");

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "Substation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceLog" ADD CONSTRAINT "MaintenanceLog_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
