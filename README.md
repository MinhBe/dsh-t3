# dsh-setup

Old machine: `powershell -ExecutionPolicy Bypass -File .\save.ps1`, then commit and push.

New machine: clone this repo, then `powershell -ExecutionPolicy Bypass -File .\setup.ps1`.

Never commit `.credentials.yaml`, the `.dsh-*` folders or the `.t3` folder. Sign in again on each machine.
