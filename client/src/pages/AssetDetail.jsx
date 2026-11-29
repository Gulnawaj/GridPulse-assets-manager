import React, { lazy, Suspense, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addMaintenance, getAsset } from "../api/client.js";
import MaintenanceTimeline from "../components/MaintenanceTimeline.jsx";
import NumericInput from "../components/NumericInput.jsx";
import Skeleton from "../components/Skeleton.jsx";
import { useToast } from "../components/Toast.jsx";
import { getLocalDateString } from "../utils/formatters.js";
const ScoreBreakdownChart = lazy(() => import("../components/ScoreBreakdownChart.jsx"));
const messageFor = (error) => error.response?.data?.error?.message || "Could not save the maintenance log";

export default function AssetDetail() {
  const { id } = useParams(); const queryClient = useQueryClient(); const toast = useToast();
  const { data: asset, isError, error, refetch } = useQuery({ queryKey: ["asset", id], queryFn: () => getAsset(id) });
  const [cost, setCost] = useState(""); const [errors, setErrors] = useState({}); const [flashLatest, setFlashLatest] = useState(false);
  const mutation = useMutation({ mutationFn: (data) => addMaintenance(id, data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset", id] }); queryClient.invalidateQueries({ queryKey: ["assets"] }); queryClient.invalidateQueries({ queryKey: ["summary"] }); queryClient.invalidateQueries({ queryKey: ["plan"] }); setCost(""); setFlashLatest(true); window.setTimeout(() => setFlashLatest(false), 1500); toast("Maintenance log saved"); }, onError: (error) => toast(messageFor(error), "error") });
  if (isError && !asset) return <section className="panel"><h1>Could not load asset</h1><p>{error.message}</p><button onClick={() => refetch()}>Retry</button></section>;
  if (!asset) return <><Skeleton className="skeleton-title" /><Skeleton className="skeleton-panel" /></>;
  const submit = (event) => { event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement); const date = form.get("date"); const next = {}; const today = getLocalDateString(); if (!date) next.date = "Maintenance date is required"; else if (date > today) next.date = "Maintenance date cannot be in the future"; else if (date < asset.installDate.slice(0, 10)) next.date = "Maintenance date cannot be before the install date"; if (cost && !/^\d+$/.test(cost)) next.cost = "Cost must be a non-negative whole number"; const notes = form.get("notes"); if (!notes) next.notes = "Notes are required"; else if (notes.length > 500) next.notes = "Notes must be 500 characters or fewer"; setErrors(next); if (Object.keys(next).length) return; mutation.mutate({ date, type: form.get("type"), notes, cost: cost ? Number(cost.replaceAll(",", "")) : 0, conditionAfter: form.get("conditionAfter") || undefined }, { onSuccess: () => formElement.reset() }); };
  const changeCost = (value) => { setCost(value); setErrors((current) => ({ ...current, cost: "" })); };
  const validateCost = (message) => setErrors((current) => ({ ...current, cost: message }));
  return <><h1>{asset.name}</h1><p className="muted">Rank {asset.rank} of {asset.totalAssets}</p><div className="two"><section className="panel"><h2>Health index: {asset.score.healthIndex}%</h2><p>{asset.reasoning}</p><Suspense fallback={<Skeleton className="skeleton-panel" />}><ScoreBreakdownChart breakdown={asset.score.breakdown} /></Suspense></section><section className="panel"><h2>Maintenance history</h2><MaintenanceTimeline logs={asset.maintenanceLogs} flashLatest={flashLatest} /><form className="maintenance-log-form" noValidate onSubmit={submit}><h3>Add maintenance log</h3><div className="maintenance-log-grid"><label>Date<input name="date" type="date" /></label><label>Type<select name="type">{["INSPECTION", "REPAIR", "OVERHAUL", "TESTING"].map((x) => <option key={x}>{x}</option>)}</select></label><small className="field-error">{errors.date}</small><span /><label>Cost INR<NumericInput value={cost} onChange={changeCost} onValidationChange={validateCost} placeholder="0" aria-describedby="maintenance-cost-error" /></label><label>Condition after<select name="conditionAfter"><option value="">No condition update</option>{["GOOD", "FAIR", "POOR", "CRITICAL"].map((x) => <option key={x}>{x}</option>)}</select></label><small className="field-error" id="maintenance-cost-error">{errors.cost}</small><span /><label className="full-width">Notes<textarea name="notes" placeholder="Notes" maxLength="500" /></label><small className="field-error full-width">{errors.notes}</small></div><button disabled={mutation.isPending}>{mutation.isPending && <span className="spinner" />} {mutation.isPending ? "Saving..." : "Save log"}</button></form></section></div></>;
}
