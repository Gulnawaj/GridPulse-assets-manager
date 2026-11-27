import React, { useLayoutEffect, useRef, useState } from "react";

export const digitsOnly = (value) => value.replace(/\D/g, "");
export const formatIndianNumber = (value) => value ? new Intl.NumberFormat("en-IN").format(Number(value)) : "";

export default function NumericInput({ value, onChange, onValidationChange, ...props }) {
  const inputRef = useRef(null);
  const [nextCursor, setNextCursor] = useState(null);
  const formattedValue = formatIndianNumber(value);

  useLayoutEffect(() => {
    if (nextCursor === null || !inputRef.current) return;
    let seenDigits = 0;
    let cursor = 0;
    for (; cursor < formattedValue.length && seenDigits < nextCursor; cursor += 1) {
      if (/\d/.test(formattedValue[cursor])) seenDigits += 1;
    }
    inputRef.current.setSelectionRange(cursor, cursor);
    setNextCursor(null);
  }, [formattedValue, nextCursor]);

  const handleChange = (event) => {
    const enteredValue = event.target.value;
    const digitsBeforeCursor = digitsOnly(
      enteredValue.slice(0, event.target.selectionStart),
    ).length;
    const invalidCharacter = /[^\d,]/.test(enteredValue);
    setNextCursor(digitsBeforeCursor);
    onChange(digitsOnly(enteredValue));
    onValidationChange?.(
      invalidCharacter ? "Enter whole numbers using digits only" : "",
    );
  };

  return <input ref={inputRef} type="text" inputMode="numeric" value={formattedValue} onWheel={(event) => event.currentTarget.blur()} onChange={handleChange} {...props} />;
}
