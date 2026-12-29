import { useEffect, useState } from 'react';
import {
  EMPTY_ITEM,
  ITEM_FIELDS,
  ITEM_FIELD_LABELS,
  normalizeApiFieldErrors,
  validateField,
  validateItem,
} from '../api/contract.js';
import './ItemForm.css';

/** The only non-text field is quantity, which is a number input. */
const FIELD_INPUT_TYPE = { quantity: 'number' };

/** DOM ids per field, derived from the contract's field list. */
const FIELD_IDS = Object.fromEntries(ITEM_FIELDS.map((field) => [field, `item-${field}`]));
const FIELD_ERROR_IDS = Object.fromEntries(
  ITEM_FIELDS.map((field) => [field, `${FIELD_IDS[field]}-error`]),
);

/** Values are strings while typing, whatever the seeded item holds. */
function toInputValue(value) {
  if (value === undefined || value === null) return '';
  return String(value);
}

/** An error map with `field`'s message replaced, or dropped when there is none. */
function withFieldError(errors, field, message) {
  const next = { ...errors };
  if (message === null) delete next[field];
  else next[field] = message;
  return next;
}

/**
 * Item form: one controlled input per item field, each validation message
 * taken from the contract schema and rendered immediately below its field.
 *
 * Props:
 *   initialValues  item seeding the fields (default EMPTY_ITEM); the fields
 *                  re-seed whenever those values change
 *   submitLabel    label of the submit button (default 'Create item')
 *   onSubmit       required; receives `{ name, sku, quantity }` with trimmed
 *                  text and a numeric quantity. It returns (or resolves)
 *                  `{ ok: true }` or nothing on success, `{ ok: false, error }`
 *                  on failure, and may reject. Field-level errors in either
 *                  failure shape are rendered inline; any other failure is the
 *                  caller's to report.
 *   onCancel       when supplied, renders a Cancel button that calls it
 */
export function ItemForm({
  initialValues = EMPTY_ITEM,
  submitLabel = 'Create item',
  onSubmit,
  onCancel,
}) {
  const initialName = toInputValue(initialValues?.name);
  const initialSku = toInputValue(initialValues?.sku);
  const initialQuantity = toInputValue(initialValues?.quantity);

  const [values, setValues] = useState({
    name: initialName,
    sku: initialSku,
    quantity: initialQuantity,
  });
  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Re-seed when the edited item changes. The dependencies are the field
  // values themselves, so a parent re-rendering with an equal item object
  // leaves what the user typed alone.
  useEffect(() => {
    setValues({ name: initialName, sku: initialSku, quantity: initialQuantity });
    setErrors({});
    setHasSubmitted(false);
  }, [initialName, initialSku, initialQuantity]);

  // A field is validated only on submit, and from then on re-validated as it
  // changes or loses focus. Validating before the first submit would insert a
  // message into the flow and shift the submit button away from a click in
  // progress.
  function handleChange(field, rawValue) {
    setValues((current) => ({ ...current, [field]: rawValue }));
    if (hasSubmitted) {
      setErrors((current) => withFieldError(current, field, validateField(field, rawValue)));
    }
  }

  function handleBlur(field, rawValue) {
    if (hasSubmitted) {
      setErrors((current) => withFieldError(current, field, validateField(field, rawValue)));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    // Without a submit handler there is nowhere to send the values.
    if (typeof onSubmit !== 'function') return;

    setHasSubmitted(true);
    const { valid, errors: validationErrors } = validateItem(values);
    if (!valid) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const payload = {
      name: values.name.trim(),
      sku: values.sku.trim(),
      quantity: values.quantity.trim() === '' ? '' : Number(values.quantity),
    };

    try {
      const result = await onSubmit(payload);
      if (result && result.ok === false) {
        setErrors(normalizeApiFieldErrors(result.error));
        return;
      }
      setValues({ ...EMPTY_ITEM });
      setErrors({});
      setHasSubmitted(false);
    } catch (error) {
      const fieldErrors = normalizeApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="item-form" noValidate onSubmit={handleSubmit}>
      {ITEM_FIELDS.map((field) => (
        <div className="item-form__field" key={field}>
          <label className="item-form__label" htmlFor={FIELD_IDS[field]}>
            {ITEM_FIELD_LABELS[field]}
          </label>
          <input
            id={FIELD_IDS[field]}
            name={field}
            className="item-form__input"
            type={FIELD_INPUT_TYPE[field] ?? 'text'}
            value={values[field]}
            onChange={(event) => handleChange(field, event.target.value)}
            onBlur={(event) => handleBlur(field, event.target.value)}
            aria-invalid={Boolean(errors[field])}
            aria-describedby={errors[field] ? FIELD_ERROR_IDS[field] : undefined}
          />
          {errors[field] && (
            <p id={FIELD_ERROR_IDS[field]} className="field-error" role="alert">
              {errors[field]}
            </p>
          )}
        </div>
      ))}
      <div className="item-form__actions">
        <button className="item-form__submit" type="submit" aria-disabled={isSubmitting}>
          {submitLabel}
        </button>
        {onCancel && (
          <button className="item-form__cancel" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ItemForm;
