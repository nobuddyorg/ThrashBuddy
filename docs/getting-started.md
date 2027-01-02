# Getting Started Guide

This guide explains how to build the Docker images for ThrashBuddy, set up a local Kubernetes cluster, and prepare the frontend for local development. The goal is to establish a simple and efficient development workflow.

## Prerequisites

- AWS eksctl
- Docker
- Bash Shell (Git Bash on Windows is sufficient)
- AWS credentials in your user home: `~/.aws/credentials` and `~/.aws/config`
- Optional: Bruno for API

## Building Docker Images

ThrashBuddy consists of multiple containerized services running in a Kubernetes cluster. Each service requires its own Docker image.

### Prerequisites

1. **Install Docker Desktop**

   - Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop). Docker Desktop includes an easy-to-use Kubernetes integration for local development. Activate the Kubernetes support in the Docker Desktop settings.

2. **Additional Dependencies**

   - Install Helm, Visual Studio Code, and other required tools with your favorite package manager (like scoop, homebrew or apt):

     ```shell
     scoop install helm vscode eksctl aws kubectl bruno
     ```

     or

     ```shell
     sudo apt update && sudo apt install -y helm code eksctl awscli kubectl nodejs
     ```

     Both the ui and api come with their own package managers and their wrappers `npmw` and `gradlew`. They will install themselves and their dependencies.

### Building the Docker Images

The Docker images are built using predefined scripts in the project directory. These scripts leverage `docker build` while adding necessary configurations.

#### Steps to Build Images

1. Start Docker Desktop.
2. Open a **Bash shell**.
3. Navigate to the project root directory.
4. Run the following script to build all images at once:
   ```shell
   ./buddy.sh docker build-all
   ```
5. Verify the created images with:
   ```shell
   docker images | grep ^thrash-buddy/
   ```

## Setting Up a Kubernetes Cluster

A Kubernetes cluster is required to run ThrashBuddy. For local development, Docker Desktop is recommended as it comes with built-in Kubernetes support.

### Prerequisites

**Enable Kubernetes in Docker Desktop**: Go to Docker Desktop: `Settings -> Kubernetes` and enable Kubernetes.

### Starting the Cluster

1. **Ensure all required Docker images are available.**
   If needed, re-run the image build script.

2. **install into Kubernetes cluster:**
   Run the following script to start the cluster:
   ```shell
   ./buddy.sh helm install
   ```

_NOTE_: When running this command in a Linux environment, e.g. with Minikube rather than Docker Desktop, you should set a port forwarding. Minikube cannot utilize the host network, unlike Docker on Windows. So for this you must first set a port with `export SUFFIX=:8080` and afterwards run `kubectl port-forward svc/ingress-nginx-controller 8080:80`. So the complete script would be:

```shell
export SUFFIX=:8080
./buddy.sh helm install
kubectl port-forward svc/ingress-nginx-controller 8080:80
```

Then you can access the app on `http://localhost:8080`. This will also be written to the console log.

## Resetting or Stopping the Kubernetes Cluster

- **Reset the cluster:**
  Go to Docker Desktop: `Settings -> Kubernetes -> Reset Kubernetes Cluster`.

- **Stop the cluster:**
  Close Docker Desktop to stop the cluster.

## Tests

The application is equipped with a comprehensive testing strategy to ensure quality, stability, and security. The tests cover various aspects, from static code analysis to full end-to-end testing.

### Static Code Analysis

To maintain clean and maintainable code, **CodeQL** is used for static code analysis. This helps detect potential errors, security vulnerabilities, and violations of coding standards at an early stage.

Additionally, **Hadolint** is utilized for linting Dockerfiles, ensuring best practices are followed and reducing the risk of security issues or inefficiencies in containerized environments.

For dependency management, **Dependabot** is integrated to automatically check for outdated or vulnerable dependencies, keeping the project secure and up to date.

Even Kubernetes files are checked with `kube-conform` and `kube-score`.

### Unit Tests

To ensure the correctness of individual components and services, the application uses:

- **Spring Boot Test** and **Spock** for backend logic
- **Vitest** for frontend unit testing

These tests help verify that functions behave as expected in isolation, without interference from external dependencies.

### Integration Tests

Integration tests verify that different services work correctly together within the cluster. These tests are executed as **pods** inside the Kubernetes environment and can be triggered using the following command:

```bash
helm test
```

Running tests in the actual cluster environment ensures that all dependencies are properly considered.

### API Tests

With `Bruno` the API can be tested manually. It is not integrated in an automated way. The Bruno files were used for developing the API. But API- and E2E-Tests would be almost identical, I decided against API-Test automation.

### End-to-End Tests

To validate the entire application workflow — from frontend interactions to backend processing, MinIO and the Prometheus-backed Grafana dashboard — **End-to-End (E2E) tests** are implemented using **Playwright**. These tests simulate real user interactions with the UI to ensure all components function seamlessly together.

The frontend E2E tests are located in the `tests/ui` directory and can be executed with the following commands:

```bash
./npmw ci
./npmw run install
./npmw run headedTest
```

Running the tests in **headed mode** allows for real-time observation of the UI in a browser window, making debugging and visual validation easier.

### Accessibility and Lighthouse

`tests/ui/tests/accessibility.spec.ts` checks the start page and the settings against WCAG 2.2 AA with **axe**. It fakes the API, so it runs on the cluster like the other E2E tests, or without one. **Lighthouse CI** scores the start page against the budgets in `tests/ui/lighthouserc.json`. Without a cluster, both use the production build served with a stand-in API:

```bash
(cd apps/ui && ./npmw ci && ./npmw run build)
cd tests/ui
./npmw ci
./npmw run install
./npmw run serve &   # http://127.0.0.1:4173
BASE_URL=http://127.0.0.1:4173/ ./npmw run test -- accessibility
kill %1
./npmw run lighthouse   # starts its own server; uses Chrome, or the browser in CHROME_PATH
```

## GitHub Self-Hosted Runner

_NOTE_: If everything runs smooth locally, you can setup a [self-hosted GitHub runner](github-runner.md) if you like.

## Cloud Setup

_NOTE_: If everything runs smooth locally, you can go on to the [AWS Setup with EKS](aws-eks.md).
