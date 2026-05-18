#!/usr/bin/env bash
docker build -t auth-proxy-lab .
docker run --rm -p 3000:3000 auth-proxy-lab
