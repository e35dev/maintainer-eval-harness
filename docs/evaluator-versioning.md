# Evaluator Versioning

Every live maintainer decision should eventually record:

- `evaluatorVersion`
- planner prompt hash
- reviewer prompt hash
- UI-review prompt hash
- verification config hash
- case source, if replayed from this harness

When a prompt or policy changes materially, historical decisions should remain auditable but should not blindly drive active escalation counters. A failure streak created under one evaluator may not mean the same thing under the next evaluator.

The intended deploy flow:

1. Add real incidents as fixtures.
2. Run the incumbent evaluator.
3. Run the challenger evaluator.
4. Promote only if the challenger preserves known-good decisions and fixes the intended failure mode.
5. Record the new evaluator version in the live maintainer.

