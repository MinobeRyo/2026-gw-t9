"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  latitude: number;
  longitude: number;
  name?: string;
};

type Props = {
  currentLocation: Point;
  places?: Point[];
  route?: [number, number][];
  radius?: number;
  height?: number;
};

const EMPTY_PLACES: Point[] = [];
const EMPTY_ROUTE: [number, number][] = [];

export default function LeafletMap({
  currentLocation,
  places = EMPTY_PLACES,
  route = EMPTY_ROUTE,
  radius = 0,
  height = 300,
}: Props) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const map = L.map(mapRef.current).setView(
      [currentLocation.latitude, currentLocation.longitude],
      14
    );

    // OpenStreetMapの地図を表示
    L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    ).addTo(map);

    // 現在地を表示
    L.circleMarker(
      [currentLocation.latitude, currentLocation.longitude],
      {
        color: "blue",
        radius: 8,
      }
    )
      .addTo(map)
      .bindPopup("現在地");

    // 移動可能範囲の目安を表示
    if (radius > 0) {
      const circle = L.circle(
        [currentLocation.latitude, currentLocation.longitude],
        {
          radius: radius,
          color: "#6b5138",
          fillColor: "#a08566",
          fillOpacity: 0.2,
        }
      ).addTo(map);

      map.fitBounds(circle.getBounds());
    }

    // 目的地を表示
    places.forEach((place) => {
      // 店名はHTMLとして解釈させず、文字として表示する
      const label = document.createElement("span");
      label.textContent = place.name || "目的地";

      L.circleMarker(
        [place.latitude, place.longitude],
        {
          color: "red",
          radius: 8,
        }
      )
        .addTo(map)
        .bindPopup(label);
    });

    // 目的地があれば、現在地と両方が入る範囲にする
    if (places.length > 0) {
      map.fitBounds(
        L.latLngBounds([
          [currentLocation.latitude, currentLocation.longitude],
          ...places.map((p): [number, number] => [p.latitude, p.longitude]),
        ]),
        { padding: [24, 24] }
      );
    }

    // 移動経路を表示
    if (route.length > 0) {
      const line = L.polyline(route, {
        color: "blue",
      }).addTo(map);

      map.fitBounds(line.getBounds());
    }

    return () => {
      map.remove();
    };
  }, [currentLocation, places, route, radius]);

  return (
    <div
      ref={mapRef}
      style={{ width: "100%", height }}
    />
  );
}