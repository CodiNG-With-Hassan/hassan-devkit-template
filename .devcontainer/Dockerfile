# Toolbox image of the dev container. Build context: the repo root.
FROM node:26-trixie

# The workspace declares the versions: pnpm is installed from `packageManager`, and a Node major
# that differs from .nvmrc fails the build.
COPY .nvmrc package.json /tmp/workspace/
RUN cd /tmp/workspace \
  && declared="$(cut -d. -f1 .nvmrc)" \
  && actual="$(node -p 'process.versions.node.split(".")[0]')" \
  && if [ "$declared" != "$actual" ]; then \
       echo ".nvmrc declares Node $declared, this image has Node $actual: update FROM" >&2; exit 1; \
     fi \
  && npm install -g "$(node -p 'require("./package.json").packageManager.split("+")[0]')" \
  && rm -rf /tmp/workspace

# The system libraries Chromium needs for the e2e suite, at the Playwright version it declares.
# The browser itself is downloaded in postCreateCommand, by the installed version.
COPY apps/e2e/package.json /tmp/e2e/
RUN npx --yes "playwright@$(node -p 'require("/tmp/e2e/package.json").devDependencies["@playwright/test"]')" install-deps chromium \
  && rm -rf /tmp/e2e /var/lib/apt/lists/*

WORKDIR /workspace
