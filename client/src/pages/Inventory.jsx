import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAsset, getAssets, getSubstations } from "../api/client.js";
import AssetTable from "../components/AssetTable.jsx";
import NumericInput from "../components/NumericInput.jsx";
import Skeleton from "../components/Skeleton.jsx";
import { useToast } from "../components/Toast.jsx";
import { getLocalDateString } from "../utils/formatters.js";

const types = ["POWER_TRANSFORMER", "CIRCUIT_BREAKER", "SWITCHGEAR", "SURGE_ARRESTER", "PROTECTION_RELAY", "STATION_BATTERY"];
const conditions = ["GOOD", "FAIR", "POOR", "CRITICAL"];
const initial = { name: "", type: types[0], substationId: "", installDate: "", expectedLifeYears: "30", condition: "GOOD", criticality: "MEDIUM", customersServed: "", replacementCost: "", manufacturer: "", hasBackup: false };
const messageFor = (error) => error.response?.data?.error?.message || "Could not save the asset";

function InventorySkeleton() { return <><Skeleton className="skeleton-title" /><Skeleton className="skeleton-controls" /><Skeleton className="skeleton-panel" /></>; }

export default function Inventory() {
  const [filters, setFilters] = useState({ search: "", type: "", condition: "", substationId: "" });
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const toast = useToast(); const queryClient = useQueryClient();
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => window.clearTimeout(timeoutId);
  }, [filters.search]);
  const cleanedFilters = useMemo(() => {
    const effectiveFilters = { ...filters, search: debouncedSearch };
    return Object.fromEntries(Object.entries(effectiveFilters).filter(([, value]) => value));
  }, [filters, debouncedSearch]);
  const { data: assets, isLoading, isError, error, refetch } = useQuery({ queryKey: ["assets", cleanedFilters], queryFn: () => getAssets(cleanedFilters), placeholderData: (previousData) => previousData });
  const { data: substations = [] } = useQuery({ queryKey: ["substations"], queryFn: getSubstations });
  const assetList = assets || [];
  const mutation = useMutation({ mutationFn: createAsset, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["assets"] }); queryClient.invalidateQueries({ queryKey: ["summary"] }); queryClient.invalidateQueries({ queryKey: ["plan"] }); setShowCreateForm(false); setForm(initial); toast("Asset saved"); }, onError: (error) => toast(messageFor(error), "error") });
  const change = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const changeNumeric = (name, value) => { change(name, value); setErrors((current) => ({ ...current, [name]: "" })); };
  const validateNumeric = (name, message) => setErrors((current) => ({ ...current, [name]: message }));
  const submit = (event) => { event.preventDefault(); const next = {}; const today = getLocalDateString(); if (!form.name.trim()) next.name = "Asset name is required"; if (!form.substationId) next.substationId = "Select a substation"; if (!form.installDate) next.installDate = "Install date is required"; else if (form.installDate > today) next.installDate = "Install date cannot be in the future"; if (+form.expectedLifeYears <= 0) next.expectedLifeYears = "Expected life must be greater than 0"; if (!form.customersServed) next.customersServed = "Customers served is required"; else if (!/^\d+$/.test(form.customersServed)) next.customersServed = "Customers must be a non-negative whole number"; if (!form.replacementCost) next.replacementCost = "Replacement cost is required"; else if (!/^\d+$/.test(form.replacementCost)) next.replacementCost = "Replacement cost must be a non-negative whole number"; if (!form.manufacturer.trim()) next.manufacturer = "Manufacturer is required"; setErrors(next); if (Object.keys(next).length) return; mutation.mutate({ ...form, expectedLifeYears: +form.expectedLifeYears, customersServed: Number(form.customersServed.replaceAll(",", "")), replacementCost: Number(form.replacementCost.replaceAll(",", "")) }); };
  if (isError && !assets) return <section className="panel"><h1>Could not load assets</h1><p>{error.message}</p><button onClick={() => refetch()}>Retry</button></section>;
  if (isLoading && !assets) return <InventorySkeleton />;
  return <><h1>Asset inventory</h1><div className="filters"><input placeholder="Search assets" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /><select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}><option value="">All types</option>{types.map((x) => <option key={x}>{x}</option>)}</select><select value={filters.condition} onChange={(e) => setFilters({ ...filters, condition: e.target.value })}><option value="">All conditions</option>{conditions.map((x) => <option key={x}>{x}</option>)}</select><select value={filters.substationId} onChange={(e) => setFilters({ ...filters, substationId: e.target.value })}><option value="">All substations</option>{substations.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}</select><button onClick={() => setShowCreateForm(!showCreateForm)}>Add asset</button></div>
    {showCreateForm && <section className="panel"><form noValidate onSubmit={submit}><input value={form.name} onChange={(e) => change("name", e.target.value)} placeholder="Asset name" /><small className="field-error">{errors.name}</small><select value={form.type} onChange={(e) => change("type", e.target.value)}>{types.map((x) => <option key={x}>{x}</option>)}</select><select value={form.substationId} onChange={(e) => change("substationId", e.target.value)}><option value="">Select substation</option>{substations.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}</select><small className="field-error">{errors.substationId}</small><label>Install date<input type="date" value={form.installDate} onChange={(e) => change("installDate", e.target.value)} /></label><small className="field-error">{errors.installDate}</small><NumericInput value={form.expectedLifeYears} onChange={(v) => changeNumeric("expectedLifeYears", v)} onValidationChange={(message) => validateNumeric("expectedLifeYears", message)} placeholder="Expected life (years)" /><small className="field-error">{errors.expectedLifeYears}</small><select value={form.condition} onChange={(e) => change("condition", e.target.value)}>{conditions.map((x) => <option key={x}>{x}</option>)}</select><select value={form.criticality} onChange={(e) => change("criticality", e.target.value)}>{["LOW", "MEDIUM", "HIGH"].map((x) => <option key={x}>{x}</option>)}</select><NumericInput value={form.customersServed} onChange={(v) => changeNumeric("customersServed", v)} onValidationChange={(message) => validateNumeric("customersServed", message)} placeholder="Customers served" /><small className="field-error">{errors.customersServed}</small><NumericInput value={form.replacementCost} onChange={(v) => changeNumeric("replacementCost", v)} onValidationChange={(message) => validateNumeric("replacementCost", message)} placeholder="Cost in INR (e.g. 800000)" /><small className="field-error">{errors.replacementCost}</small><input value={form.manufacturer} onChange={(e) => change("manufacturer", e.target.value)} placeholder="Manufacturer" /><small className="field-error">{errors.manufacturer}</small><label><input checked={form.hasBackup} onChange={(e) => change("hasBackup", e.target.checked)} type="checkbox" /> Backup available</label><button disabled={mutation.isPending}>{mutation.isPending && <span className="spinner" />} {mutation.isPending ? "Saving..." : "Save asset"}</button></form></section>}
    <section className="panel"><AssetTable assets={assetList} /></section></>;
}
