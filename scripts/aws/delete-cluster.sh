#!/bin/bash
# Description: Delete an existing AWS cluster.

set -e
set -o pipefail

pushd "$(dirname "$0")" >/dev/null

. ./env.sh

if ! describe_output=$(aws eks describe-cluster --name "$EKS_CLUSTER_NAME" --query cluster.status --output text 2>&1); then
    if [[ "$describe_output" == *ResourceNotFoundException* ]]; then
        echo "Cluster $EKS_CLUSTER_NAME does not exist, nothing to delete."
        popd >/dev/null
        exit 0
    fi
    echo "$describe_output" >&2
    exit 1
fi

../helm/uninstall.sh -remote

eksctl utils write-kubeconfig --cluster "$EKS_CLUSTER_NAME" && kubectl config use-context "$(kubectl config get-contexts -o name | grep "$EKS_CLUSTER_NAME")"
eksctl delete cluster --name "$EKS_CLUSTER_NAME"

popd >/dev/null
