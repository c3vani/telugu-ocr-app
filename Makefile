.PHONY: help build up down restart logs clean dev

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build the container images
	podman-compose build

up: ## Start the application
	podman-compose up -d

down: ## Stop the application
	podman-compose down

restart: ## Restart the application
	podman-compose restart

logs: ## View application logs
	podman-compose logs -f

clean: ## Remove all containers, volumes, and images
	podman-compose down -v
	podman rmi telugu-ocr-app_telugu-ocr-app 2>/dev/null || true

dev: ## Start development server locally
	npm install
	npm run dev

prod-build: ## Build for production locally
	npm install
	npm run build

status: ## Show container status
	podman-compose ps
