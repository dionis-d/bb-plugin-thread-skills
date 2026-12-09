---
name: thread-skills
description: Inspect the skills requested or loaded in a BB thread and find the recorded evidence.
---

Open the thread’s Info tab and read Skills, or run `bb plugin run thread-skills [thread-id]`. The CLI defaults to the current thread and returns the most recent 500 matching records. Select **Fetch statistics** in the Info tab or the left sidebar. Select **Refresh statistics** to read newer events.

Requested means BB recorded a skill command mention. Loaded means the history contains a skill instruction block, a successful Skill tool invocation, or evidence of a skill file read. Failed means the recorded tool or process failed. A skill can appear several times. Each entry gives the exact event number and links to the preceding request when available. To inspect event N, use `bb thread log <thread-id> --json --after-seq <N minus one> --limit 1`.

Providers differ in what they record. A provider may privately inject instructions without adding a load event. Compound shell commands with ambiguous output can leave a read unconfirmed.
