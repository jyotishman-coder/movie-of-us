# Movie Of Us: Python standard library only, no packages to install.
FROM python:3.12-slim
WORKDIR /app
COPY . .
# Secrets (GEMINI_API_KEY, STRIPE_*, RESEND_API_KEY, ADMIN_EMAILS...) come from the host's secret store at run time,
# never from this image. Orders, photos and movies live on a mounted volume at /data.
ENV HOST=0.0.0.0 PORT=8080 DATA_DIR=/data TRUST_PROXY=1 PYTHONUNBUFFERED=1
RUN useradd -m app && mkdir -p /data && chown app /data
USER app
EXPOSE 8080
HEALTHCHECK CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/health')"
CMD ["python3", "server.py"]
