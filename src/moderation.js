const WARNING_LIMIT = 3;
const TIMEOUT_MS = 24 * 60 * 60 * 1000;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsBlockedTerm(message, terms) {
  return terms.some((term) => {
    const words = term.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return false;

    const phrase = words.map(escapeRegExp).join("\\s+");
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}_])${phrase}(?=$|[^\\p{L}\\p{N}_])`,
      "iu",
    );
    return pattern.test(message);
  });
}

function getModerationAction(warningCount) {
  if (warningCount >= WARNING_LIMIT) return { type: "timeout" };

  const nextWarning = warningCount + 1;
  return {
    type: "warning",
    warningCount: nextWarning,
    isLastWarning: nextWarning === WARNING_LIMIT,
  };
}

module.exports = {
  TIMEOUT_MS,
  WARNING_LIMIT,
  containsBlockedTerm,
  getModerationAction,
};
