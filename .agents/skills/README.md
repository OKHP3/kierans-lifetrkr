# Agent skills live in OKHP3/skillz

[OKHP3/skillz](https://github.com/OKHP3/skillz) is the one skills source for every agent that works in this repository. This folder no longer holds copies.

On December 31, 2026, 48 skill folders were removed from here. Every skill file in them already exists in the skillz Git history, so nothing was lost. Most copies were older than the skillz versions. The August 26, 2026 review of the live app was filed beside one of the copies. It belongs to this project, so it moved to [`docs/lifetrkr-review-2026-08-26.md`](../../docs/lifetrkr-review-2026-08-26.md) with its JSON record.

## Use a skill here

An agent that can already reach a shared skillz library needs nothing from this folder. A session that sees only this repository, such as Replit or a cloud coding agent, won't find a skill until it is copied in. Copy only the skills the task needs:

```bash
git clone --depth 1 https://github.com/OKHP3/skillz.git /tmp/skillz
cp -R /tmp/skillz/universal/okhp3-repository-organizer .agents/skills/
```

Git ignores everything in this folder except this file, so working copies stay local. Delete a copy when the task is done. Send improvements to skillz, not here.

The setup prompts in `.agents/prompts/` look for their skills in this folder. Copy in the ones they name first. Skip their `okhp3-skill-cataloger` step, because this folder no longer has a catalog to refresh.

## Skills that started here

`okhp3-celestial-data` and `okhp3-daily-oracle` were written in this repository and stay in [`skills/`](../../skills/). The current versions of both are in skillz under [`lifetrkr/`](https://github.com/OKHP3/skillz/tree/main/lifetrkr), so use those for new work.

## Renamed skills

| Old name | Current skill in skillz |
|---|---|
| `okhp3-future-state-strategy` | `process-capture/okhp3-future-state-change-strategy` |
| `okhp3-handoff-packaging` | `process-capture/okhp3-publication-handoff-packaging` |
| `okhp3-process-gap-analysis` | `process-capture/okhp3-process-gap-exception-analysis` |
| `okhp3-process-capture` | `process-capture/okhp3-recurring-task-capture` |
| `okhp3-repl-repo-janitor`, `okhp3-replit-repl-janitor` | `replit/okhp3-replit-repository-janitor` |
