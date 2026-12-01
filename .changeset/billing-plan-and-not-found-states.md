---
"@omnidotdev/signet-app": patch
---

The workspace billing page now shows the plan the workspace is actually on, with a loading placeholder until it is known, instead of always reading Free. Workspace and resource pages no longer crash: an unknown workspace or resource shows a not-found message with a way back, and a just-created workspace's pages load instead of staying blank
