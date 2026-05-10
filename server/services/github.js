import { Octokit } from "@octokit/rest";

export function createGitHubClient(token) {
  return new Octokit({
    auth: token,
    userAgent: "mendi/0.1.0"
  });
}

export async function listRepos(token) {
  const octokit = createGitHubClient(token);
  const repos = await octokit.paginate(octokit.rest.repos.listForAuthenticatedUser, {
    per_page: 100,
    sort: "updated",
    affiliation: "owner,collaborator,organization_member"
  });

  return repos.map((repo) => ({
    id: repo.id,
    fullName: repo.full_name,
    name: repo.name,
    owner: repo.owner.login,
    private: repo.private,
    defaultBranch: repo.default_branch,
    updatedAt: repo.updated_at
  }));
}

export async function getBranchHead({ token, owner, repo, branch }) {
  const octokit = createGitHubClient(token);
  const { data } = await octokit.rest.git.getRef({
    owner,
    repo,
    ref: `heads/${branch}`
  });

  return data.object.sha;
}

export async function createBranch({ token, owner, repo, baseBranch, branch }) {
  const octokit = createGitHubClient(token);
  const sha = await getBranchHead({ token, owner, repo, branch: baseBranch });

  await octokit.rest.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branch}`,
    sha
  });

  return { branch, sha };
}

export async function putFileContents({ token, owner, repo, branch, path, content, message }) {
  const octokit = createGitHubClient(token);
  let sha;

  try {
    const existing = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ref: branch
    });

    if (!Array.isArray(existing.data)) {
      sha = existing.data.sha;
    }
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }
  }

  const { data } = await octokit.rest.repos.createOrUpdateFileContents({
    owner,
    repo,
    path,
    branch,
    sha,
    message,
    content: Buffer.from(content, "utf8").toString("base64")
  });

  return {
    commitSha: data.commit.sha,
    path
  };
}

export async function openPullRequest({ token, owner, repo, branch, baseBranch, title, body }) {
  const octokit = createGitHubClient(token);
  const { data } = await octokit.rest.pulls.create({
    owner,
    repo,
    head: branch,
    base: baseBranch,
    title,
    body
  });

  return {
    number: data.number,
    url: data.html_url
  };
}
