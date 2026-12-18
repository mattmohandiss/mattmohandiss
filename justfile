default:
    @just --list

# Install dependencies from the lockfile
setup:
    npm ci

# Start the development server
dev:
    npm run dev

# Build the static site in dist/
build:
    npm run build

# Build and serve the production site locally
preview: build
    npm run preview

# Check development file formatting
fmt:
    just --fmt --check
    nixfmt --check flake.nix

# Check tracked changes for whitespace errors
lint:
    git diff --check HEAD

# Smoke-test the generated site
test: build
    test -s dist/index.html
    test -s dist/research/index.html
    test -s dist/resume/index.html
    test -s dist/404.html

# Run all local checks
check: fmt lint test

# Remove generated site files and Astro cache
clean:
    rm -rf dist .astro
