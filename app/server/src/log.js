// Structured JSON logs -> stdout -> Docker awslogs driver -> CloudWatch Logs.
// Never log card numbers or other secrets.
function out(level, event, fields = {}) {
  process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level, event, ...fields }) + '\n');
}
module.exports = {
  info: (e, f) => out('info', e, f),
  warn: (e, f) => out('warn', e, f),
  error: (e, f) => out('error', e, f),
};
