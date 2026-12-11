"use client";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
};

export default function TimeSelector({
  label,
  value,
  min,
  max,
  onChange,
}: Props) {
  const totalMinutes = Math.round(value * 30);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const time =
    String(hours).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0");

  return (
    <div className="stepper">
      <span>{label}</span>

      <input
        type="text"
        defaultValue={time}
        placeholder="18:30"
        aria-label={label}
        maxLength={5}
        onBlur={(e) => {
          const match = e.target.value.match(
            /^(\d{1,2}):(\d{2})$/
          );

          if (!match) {
            e.target.value = time;
            return;
          }

          const h = Number(match[1]);
          const m = Number(match[2]);

          if (
            h > 24 ||
            m > 59 ||
            (h === 24 && m !== 0)
          ) {
            e.target.value = time;
            return;
          }

          const v = (h * 60 + m) / 30;

          if (v < min || v > max) {
            e.target.value = time;
            return;
          }

          onChange(v);

          e.target.value =
            String(h).padStart(2, "0") +
            ":" +
            String(m).padStart(2, "0");
        }}
        style={{
          width: "90px",
          textAlign: "center",
          border: "none",
          background: "transparent",
          fontSize: "20px",
          fontWeight: "bold",
          color: "inherit",
        }}
      />
    </div>
  );
}