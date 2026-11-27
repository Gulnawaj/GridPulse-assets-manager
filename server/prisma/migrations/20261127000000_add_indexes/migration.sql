-- Improve the filters and latest-maintenance lookups used by the API.
CREATE INDEX "Asset_substationId_idx" ON "Asset"("substationId");
CREATE INDEX "Asset_type_idx" ON "Asset"("type");
CREATE INDEX "Asset_condition_idx" ON "Asset"("condition");
CREATE INDEX "MaintenanceLog_assetId_date_idx" ON "MaintenanceLog"("assetId", "date");
