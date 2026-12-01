const slots = [
  "07:00", "08:00", "09:00",
  "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00",
  "16:00", "17:00", "18:00"
];

export default function SlotGrid({
  selected,
  onSelect,
  booked = ["08:00", "11:00", "14:00"]
}) {
  return (
    <div className="slot-grid">

      {slots.map((slot) => {
        const unavailable = booked.includes(slot);

        return (
          <button
            key={slot}
            disabled={unavailable}
            onClick={() => onSelect?.(slot)}
            className={`
              slot-item
              ${unavailable ? "booked" : ""}
              ${selected === slot ? "selected" : ""}
            `}
          >
            <strong>{slot}</strong>

            <small>
              {unavailable ? "Terisi" : "Tersedia"}
            </small>

          </button>
        );
      })}

    </div>
  );
}