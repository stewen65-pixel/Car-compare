#!/usr/bin/env python3
import base64
import json
import os
import subprocess
import sys

REPO = "stewen65-pixel/Car-compare"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def push_files(file_rel_paths, commit_message):
    print(f"Preparing to commit {len(file_rel_paths)} file(s) via GitHub Git Data API...")
    
    # 1. Get current commit sha and base tree sha
    res = subprocess.run(["gh", "api", f"/repos/{REPO}/git/refs/heads/main"], capture_output=True, text=True, check=True)
    parent_sha = json.loads(res.stdout)["object"]["sha"]
    res = subprocess.run(["gh", "api", f"/repos/{REPO}/git/commits/{parent_sha}"], capture_output=True, text=True, check=True)
    base_tree_sha = json.loads(res.stdout)["tree"]["sha"]
    
    # 2. Create blobs
    tree_items = []
    for rel_path in file_rel_paths:
        abs_path = os.path.join(ROOT, rel_path)
        if not os.path.exists(abs_path):
            tree_items.append({
                "path": rel_path,
                "mode": "100644",
                "type": "blob",
                "sha": None
            })
            print(f"  ✓ Delete entry for {rel_path}")
            continue
        with open(abs_path, "rb") as f:
            b64_content = base64.b64encode(f.read()).decode("ascii")
        blob_payload = {
            "content": b64_content,
            "encoding": "base64"
        }
        res = subprocess.run([
            "gh", "api", "--method", "POST", f"/repos/{REPO}/git/blobs",
            "--input", "-"
        ], input=json.dumps(blob_payload), text=True, capture_output=True, check=True)
        blob_sha = json.loads(res.stdout)["sha"]
        tree_items.append({
            "path": rel_path,
            "mode": "100644",
            "type": "blob",
            "sha": blob_sha
        })
        print(f"  ✓ Blob created for {rel_path}: {blob_sha[:8]}")

    # 3. Create tree
    tree_payload = {
        "base_tree": base_tree_sha,
        "tree": tree_items
    }
    res = subprocess.run([
        "gh", "api", "--method", "POST", f"/repos/{REPO}/git/trees",
        "--input", "-"
    ], input=json.dumps(tree_payload), text=True, capture_output=True, check=True)
    new_tree_sha = json.loads(res.stdout)["sha"]
    print(f"  ✓ Tree created: {new_tree_sha[:8]}")

    # 4. Create commit
    commit_payload = {
        "message": commit_message,
        "tree": new_tree_sha,
        "parents": [parent_sha]
    }
    res = subprocess.run([
        "gh", "api", "--method", "POST", f"/repos/{REPO}/git/commits",
        "--input", "-"
    ], input=json.dumps(commit_payload), text=True, capture_output=True, check=True)
    new_commit_sha = json.loads(res.stdout)["sha"]
    print(f"  ✓ Commit created: {new_commit_sha[:8]}")

    # 5. Update ref
    update_payload = {
        "sha": new_commit_sha,
        "force": False
    }
    res = subprocess.run([
        "gh", "api", "--method", "PATCH", f"/repos/{REPO}/git/refs/heads/main",
        "--input", "-"
    ], input=json.dumps(update_payload), text=True, capture_output=True, check=True)
    print(f"  ✓ Ref updated to {new_commit_sha[:8]}")

    subprocess.run(["git", "-C", ROOT, "fetch", "origin", "main"], capture_output=True, text=True, check=True)
    res = subprocess.run(["git", "-C", ROOT, "reset", "--hard", "origin/main"], capture_output=True, text=True, check=True)
    print(f"  ✓ Local git synced: {res.stdout.strip()}")
    return new_commit_sha


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 github_push.py <commit_message> <file1> [file2...]")
        sys.exit(1)
    msg = sys.argv[1]
    files = sys.argv[2:]
    push_files(files, msg)
