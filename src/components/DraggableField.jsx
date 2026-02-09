import { useDraggable, useDroppable } from "@dnd-kit/core";

function DraggableItem({ field }) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: field.column_name,
    data: field,
  });

  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className="drag-item">
      {field.column_name}
    </div>
  );
}

export default function DraggableField({ title, fields, onDrop }) {
  const { setNodeRef } = useDroppable({
    id: title,
  });

  return (
    <div className="drag-group" ref={setNodeRef}>
      <div className="drag-title">{title}</div>
      {fields.map((f) => (
        <DraggableItem key={f.column_name} field={f} />
      ))}
    </div>
  );
}
