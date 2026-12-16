// Shared helpers used by all routes (BASE - owned by the team lead).
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const badRequest = (res, message) => res.status(400).json({ error: message });
const notFound = (res, message) => res.status(404).json({ error: message });
const checkId = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
const text = (v) => (typeof v === 'string' ? v.trim() : undefined);
const startOfToday = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};


module.exports = { escapeRegex, badRequest, notFound, checkId, text, startOfToday };
