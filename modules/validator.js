export const PRIORITIES = ['low', 'medium', 'high'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  const year = date.getUTCFullYear();
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    year >= 2000 &&
    year <= 2100
  );
}

export function validateTask(body) {
  const errors = [];

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object'] };
  }

  if (!isNonEmptyString(body.title)) {
    errors.push('"title" is required and must be a non-empty string');
  } else if (body.title.trim().length < 3 || body.title.trim().length > 120) {
    errors.push('"title" must be between 3 and 120 characters');
  }

  if (!isNonEmptyString(body.subject)) {
    errors.push('"subject" is required and must be a non-empty string');
  } else if (body.subject.trim().length < 2 || body.subject.trim().length > 50) {
    errors.push('"subject" must be between 2 and 50 characters');
  }

  if (!isValidDate(body.deadline)) {
    errors.push('"deadline" is required and must be a valid date in the format YYYY-MM-DD');
  }

  if (!PRIORITIES.includes(body.priority)) {
    errors.push(`"priority" is required and must be one of: ${PRIORITIES.join(', ')}`);
  }

  let done = false;
  if (body.done !== undefined) {
    if (typeof body.done !== 'boolean') {
      errors.push('"done" must be a boolean (true or false)');
    } else {
      done = body.done;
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
      subject: body.subject.trim(),
      deadline: body.deadline,
      priority: body.priority,
      done,
      tags,
      estimateHours,
    },
  };
}
