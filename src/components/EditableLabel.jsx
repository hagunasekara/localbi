import { useState } from "react";

export default function EditableLabel({ value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);

  function save() {
    setEditing(false);
    onChange(text);
  }

  return editing ? (
    <input
      className="editable-input"
      value={text}
      autoFocus
      onChange={(e) => setText(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === "Enter" && save()}
    />
  ) : (
    <span className="editable-label" onClick={() => setEditing(true)}>
      {value}
    </span>
  );
}
