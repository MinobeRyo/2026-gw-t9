// 現在時刻を取得
export function getCurrentTime(): string {
  const now = new Date();

  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

// 終了時刻までの残り時間を計算（分）
export function getRemainingMinutes(endTime: string): number {
  const now = new Date();
  const [hours, minutes] = endTime.split(":").map(Number);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const endMinutes = hours * 60 + minutes;

  let remaining = endMinutes - currentMinutes;

  // 日付をまたぐ場合
  if (remaining < 0) {
    remaining += 24 * 60;
  }

  return remaining;
}