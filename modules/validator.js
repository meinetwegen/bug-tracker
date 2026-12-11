export const SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const STATUSES = ['open', 'in-progress', 'resolved', 'closed'];
const DONE_STATUSES = ['resolved', 'closed'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateBug(body) {
  const errors = [];

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object'] };
  }

  if (!isNonEmptyString(body.title)) {
    errors.push('"title" is required and must be a non-empty string');
  } else if (body.title.trim().length < 3 || body.title.trim().length > 120) {
    errors.push('"title" must be between 3 and 120 characters');
  }

  if (!SEVERITIES.includes(body.severity)) {
    errors.push(`"severity" is required and must be one of: ${SEVERITIES.join(', ')}`);
  }

  if (!STATUSES.includes(body.status)) {
    errors.push(`"status" is required and must be one of: ${STATUSES.join(', ')}`);
  }

  if (!isNonEmptyString(body.assignee)) {
    errors.push('"assignee" is required and must be a non-empty string');
  } else if (body.assignee.trim().length < 2 || body.assignee.trim().length > 50) {
    errors.push('"assignee" must be between 2 and 50 characters');
  }

  let createdAt = new Date().toISOString();
  if (body.createdAt !== undefined) {
    const parsed = typeof body.createdAt === 'string' ? new Date(body.createdAt) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) {
      errors.push('"createdAt" must be a valid date string (e.g. 2026-12-01T10:00:00Z)');
    } else if (parsed.getTime() > Date.now()) {
      errors.push('"createdAt" cannot be in the future');
    } else {
      createdAt = parsed.toISOString();
    }
  }

  let resolved = DONE_STATUSES.includes(body.status);
  if (body.resolved !== undefined) {
    if (typeof body.resolved !== 'boolean') {
      errors.push('"resolved" must be a boolean (true or false)');
    } else if (STATUSES.includes(body.status) && body.resolved !== DONE_STATUSES.includes(body.status)) {
      errors.push(
        `"resolved" must be ${!body.resolved} when status is "${body.status}"`
      );
    } else {
      resolved = body.resolved;
    }
  }

  let tags = [];
  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || !body.tags.every(isNonEmptyString)) {
      errors.push('"tags" must be an array of non-empty strings');
    } else if (body.tags.length > 10) {
      errors.push('"tags" can contain at most 10 items');
    } else {
      tags = body.tags.map((tag) => tag.trim());
    }
  }

  let estimateHours = null;
  if (body.estimateHours !== undefined && body.estimateHours !== null) {
    if (typeof body.estimateHours !== 'number' || !Number.isFinite(body.estimateHours)) {
      errors.push('"estimateHours" must be a number');
    } else if (body.estimateHours < 0 || body.estimateHours > 1000) {
      errors.push('"estimateHours" must be between 0 and 1000');
    } else {
      estimateHours = body.estimateHours;
    }
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    value: {
      title: body.title.trim(),
      severity: body.severity,
      status: body.status,
      assignee: body.assignee.trim(),
      createdAt,
      resolved,
      tags,
      estimateHours,
    },
  };
}
