# Research note

GridPulse uses an explainable, condition-based risk model: a health-derived probability of failure (PoF), a service/economic consequence of failure (CoF), and risk as PoF × CoF. This mirrors the direction of Ofgem's Common Network Asset Indices Methodology (CNAIM): decisions should consider probability, consequence and intervention benefit rather than age alone.

Age is capped rather than allowed to dominate because well-maintained equipment can outlast design life. Condition receives equal PoF weight because observed condition is more actionable. Maintenance overdue status captures a leading operational indicator. Criticality, affected customers, redundancy and replacement cost create an explicit CoF trail. Every result exposes the component scores and generated narrative to make a recommendation reviewable.

Future versions should ingest transformer dissolved gas analysis (DGA), oil quality, partial discharge, breaker operation counts, battery impedance and loading. IEEE C57.104 provides DGA interpretation guidance; CIGRE technical work and ISO 55000 provide a broader asset-management context. A rule-based model was chosen over ML because the app has no representative failure labels and utility decisions require transparent reasoning. With validated historical data, calibrated survival models could complement—not replace—engineering rules.

References: Ofgem, *CNAIM Methodology*; ISO 55000, *Asset management*; IEEE C57.104, *Guide for the Interpretation of Gases Generated in Mineral Oil-Immersed Transformers*; CIGRE asset-management technical brochures.
