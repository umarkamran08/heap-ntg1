// HARNESS: this file added for this demo, not in the doc (the doc imports "./demo-layout" but never shows it).
export const ACTIVITIES = [
  "Opened the Q3 budget spreadsheet",
  "Commented on the launch plan",
  "Booked a flight to Berlin",
];
export function DemoLayout(props: {
  userName: string;
  userTimezone: string;
  recentActivity: string[];
  onUserNameChange?: (v: string) => void;
  onUserTimezoneChange?: (v: string) => void;
  onToggleActivity?: (a: string) => void;
}) {
  return (
    <div style={{ padding: 24 }}>
      <p>
        <label>
          User:{" "}
          {/* HARNESS: name box added for this demo, not in the doc (it says: change the name in your UI) */}
          <input
            data-testid="user-name"
            className="rounded border px-2 py-1"
            value={props.userName}
            onChange={(e) => props.onUserNameChange?.(e.target.value)}
          />
        </label>
      </p>
      <p>Timezone: {props.userTimezone}</p>
      <ul>{props.recentActivity.map((a) => <li key={a}>{a}</li>)}</ul>
    </div>
  );
}
