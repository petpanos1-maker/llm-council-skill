# Claude Code ecosystem — research notes (2026-09)

Έρευνα για το πώς να φτιάξουμε καλύτερο setup γύρω από Claude Code: κορυφαία GitHub repos + βασικό μοντέλο ρύθμισης. Πηγές: GitHub search (stars/ενεργότητα), WebSearch σε επίσημα docs/blogs.

**Περιορισμός εργαλείων σε αυτό το session:** το YouTube και τα περισσότερα blogs είναι blocked από το egress proxy του περιβάλλοντος (WebFetch → `EGRESS_BLOCKED`). Δεν μπόρεσα να κατεβάσω transcripts βίντεο άμεσα· η ανάλυση παρακάτω βασίζεται σε WebSearch snippets (τίτλοι/περιλήψεις βίντεο + άρθρα) και σε GitHub repo metadata. Αν θες πραγματικά transcripts, χρειάζεται να μου δώσεις τα video IDs/links χειροκίνητα ή να τρέξει αυτό εκτός αυτού του sandboxed περιβάλλοντος.

## Το μοντέλο 5 επιπέδων (συγκλίνει σε όλες τις πηγές)

| Επίπεδο | Ρόλος | Πάει σε |
|---|---|---|
| `CLAUDE.md` | Σταθεροί, project-wide κανόνες ("ποτέ μην κάνεις commit .env", conventions) | root του repo |
| Skills | Επαναχρησιμοποιήσιμα workflows, on-demand loading | `.claude/skills/` ή `~/.claude/skills/` |
| Hooks | Ντετερμινιστικά guardrails/automation (lint/format/security μετά από κάθε edit) | `.claude/hooks/` + `settings.json` |
| MCP servers | Πρόσβαση σε εξωτερικά συστήματα/δεδομένα | `.mcp.json` / global config |
| Subagents | Απομονωμένη εργασία (research, review) σε δικό της context window | `.claude/agents/` |

Κανόνας: global/σταθερά → `CLAUDE.md`. Μεγάλα workflows → Skill. Κάτι που ΠΡΕΠΕΙ να τρέχει πάντα χωρίς εξαίρεση → Hook, όχι οδηγία σε markdown.

## Top repos να έχεις σελιδοδείκτη (επιβεβαιωμένα από πολλαπλές πηγές)

- **hesreallyhim/awesome-claude-code** — η βασική curated λίστα (skills, subagents, status lines, plugins).
- **anthropics/claude-plugins-official** — επίσημο marketplace plugins από Anthropic.
- **VoltAgent/awesome-claude-code-subagents** — 100+ έτοιμοι subagents με σωστά tool permissions.
- **VoltAgent/awesome-agent-skills** — 1000+ skills, cross-compatible (Claude Code, Codex, Cursor, Gemini CLI).
- **trailofbits/skills** — security-focused skills (χρήσιμο ως παράδειγμα ποιότητας γραφής).
- **zebbern/claude-code-guide** — setup/commands/workflows από αρχάριο μέχρι power user.
- **wesammustafa/Claude-Code-Everything-You-Need-to-Know** — mental models + copy-paste παραδείγματα (setup → hooks → subagents → MCP).
- **FlorianBruniaux/claude-code-ultimate-guide** — μεγάλος οδηγός με production templates.
- **"Superpowers"** (αναφέρεται σε πολλά blogs ως το πιο διαδεδομένο development-methodology skill pack, subagent-driven dev) — δεν επιβεβαίωσα exact owner/repo μέσω GitHub search σε αυτό το session· επαλήθευσε το link πριν clone.

⚠️ Σε GitHub search εμφανίστηκαν και μερικά repos με απίστευτα/ασυνεπή star counts (π.χ. εκατοντάδες χιλιάδες stars σε repo λίγων μηνών) — μην τα εμπιστεύεσαι χωρίς να ανοίξεις το link και να δεις χειροκίνητα, μπορεί να είναι artifacts του search index.

## Πρακτικό checklist εφαρμογής (γενικό, όχι μόνο για αυτό το repo)

1. Global `~/.claude/CLAUDE.md`: βάλε μόνιμους κανόνες (π.χ. ποτέ hardcoded keys, πάντα `.env`, format μετά από edit).
2. `.claude/hooks/` για ό,τι πρέπει να τρέχει πάντα (lint/format/security check) — hook, όχι υπενθύμιση σε markdown.
3. Skills μόνο για workflows με πολλά βήματα που επαναλαμβάνονται· αλλιώς overhead χωρίς όφελος.
4. Subagents για research/review που δεν πρέπει να γεμίζει το κύριο context.
5. Πριν προσθέσεις νέο skill/plugin από τη λίστα παραπάνω: άνοιξε το repo, δες πότε έγινε τελευταίο commit, πόσα open issues — μην εμπιστεύεσαι μόνο τα stars.
