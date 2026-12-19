# Cloudflare Zero-Trust setup (follows Lab 7)

Full beginner steps are in Milestone 4 of the build plan.

- DNS: A record `hotel` -> WebPublicIp, first DNS only (grey cloud), then Proxied (orange cloud)
- TLS Full (strict): SSL/TLS -> Origin Server -> Create Certificate, then store it where only our servers can read it:
  `aws ssm put-parameter --name /hotel/cloudflare/origin-cert --type SecureString --value file://origin.pem`
  `aws ssm put-parameter --name /hotel/cloudflare/origin-key  --type SecureString --value file://origin.key`
  Re-run the pipeline: Nginx then listens on 443 with that certificate. Always Use HTTPS on.
- WAF custom rules (url_decode, Lab 7 step 6): block-sqli-words, block-xss-traversal, block-scanners, admin-by-country
- Rate limit: POST /api/bookings, 5 requests / 10 s per IP, block 10 s
- Bot Fight Mode, block AI crawlers, managed robots.txt; DDoS dashboard inspection (no live flood)
- Origin lock, network layer: managed prefix list `hotel-cloudflare-v4` with https://www.cloudflare.com/ips-v4,
  then update the stack with `CloudflarePrefixListId=pl-... WebIngressCidr=10.0.0.0/16`
- Origin lock, application layer: Transform Rule sets `X-Origin-Secret`; store the same value in
  `/hotel/cloudflare/origin-secret` and re-run the pipeline. Direct requests on 443 get 403.
- Agent-based protection: Access application on `/admin*` (one-time PIN) + WARP client enrolled in Zero Trust
