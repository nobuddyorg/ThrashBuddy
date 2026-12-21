# Self-Hosted GitHub Runner  

This README describes the installation and configuration of a self-hosted GitHub Runner. This can be useful, because GitHub default runners might not have enough free working hours or too few resources. I usually use a NUC mini PC. But this process is completely optional.

_NOTE_: The runner must have Linux installed, because some GitHub actions only work on Linux. Preferable Ubuntu so that the installation script works.

## Installation and Configuration  

1. Access your machine (virtual or physical). 

2. Clone this repository on the machine and execute the setup script from its root:  
   ```bash
   ./scripts/setup/prepare.sh
   ```  

   The script updates the system packages and installs `build-essential`, `curl`, `file`, `git` and Docker via `apt`, then Homebrew and, through it, `helm`, `kubectl`, `node`, `minikube`, `eksctl` and `awscli`. It adds the current user to the `docker` group, so Docker runs without `sudo`, and enables Docker as a systemd service, so it starts again after a reboot. It uses `apt` and `sudo`, so it is designed for Ubuntu runners. If Docker still asks for `sudo` afterwards, log out and back in.

## Adding the Runner to GitHub  

1. Open the GitHub page of the respective repository or organization.  

2. Navigate to **Settings > Actions > Runners** and click **New self-hosted runner**.  

3. Follow the instructions to generate the configuration commands for the runner (do it on the runner).  

4. Copy the generated commands and execute them on your runner:  
   - The runner tool is downloaded.  
   - The runner is configured.  
   - The runner is started as a system service.  

5. Verify in GitHub that the runner appears as active.   
