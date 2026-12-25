# Cloudflare setup

- DNS: A record `hotel` -> the web server's public IP, first DNS only (grey cloud), then Proxied (orange cloud)
- TLS Full (strict): SSL/TLS -> Origin Server -> Create Certificate, then store it where only our servers can read it:
  `aws ssm put-parameter --name /hotel/cloudflare/origin-cert --type SecureString --value file://origin.pem`
  `aws ssm put-parameter --name /hotel/cloudflare/origin-key  --type SecureString --value file://origin.key`
  Re-run the pipeline: Nginx then listens on 443 with that certificate. Always Use HTTPS on.
- WAF custom rules (with url_decode): block-sqli-words, block-xss-traversal, block-scanners, admin-by-country
- Rate limit: POST /api/bookings, 5 requests / 10 s per IP, block 10 s
- Bot Fight Mode, block AI crawlers, managed robots.txt; DDoS dashboard inspection (no live flood)
- Origin lock, network layer: managed prefix list `hotel-cloudflare-v4` with https://www.cloudflare.com/ips-v4,
  then allow port 443 in the web security group only from that prefix list (and remove the open 80/443 rules).
- Origin lock, application layer: Transform Rule sets `X-Origin-Secret`; store the same value in
  `/hotel/cloudflare/origin-secret` and re-run the pipeline. Direct requests on 443 get 403.
- Agent-based protection: Cloudflare WARP client on the device; compare /cdn-cgi/trace with WARP off (warp=off) and on (warp=on).
