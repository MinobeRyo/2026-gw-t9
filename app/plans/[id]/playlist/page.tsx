"use client";

import { useParams } from "next/navigation";
import Playlist from "@/components/Playlist";

export default function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <main className="screen paper-screen">
      <div className="peek" aria-hidden="true"><i style={{ width: "60%" }} /><i style={{ width: "80%" }} /><i style={{ width: "70%" }} /></div>
      <div className="scrim" aria-hidden="true" />
      <Playlist backHref={`/plans/${id}`} />
    </main>
  );
}
