import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import areasData from '../areas.json'
import apartmentsData from '../apartments.json'

const HELSINKI = { lng: 25.0, lat: 60.17 }
const ZOOM = 10
const COLOR = '#aa00cc'
const COLOR_SELECTED = '#6600aa'


const areasGeoJSON = {
  type: 'FeatureCollection',
  features: areasData.map((area) => ({
    type: 'Feature',
    properties: { name: area.area },
    geometry: { type: 'Polygon', coordinates: [area.shape] },
  })),
}

export default function Map() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [HELSINKI.lng, HELSINKI.lat],
      zoom: ZOOM,
    })
    mapRef.current = map

    map.on('load', () => {
      map.addSource('areas', { type: 'geojson', data: areasGeoJSON })

      map.addLayer({
        id: 'areas-fill',
        type: 'fill',
        source: 'areas',
        paint: { 'fill-color': COLOR, 'fill-opacity': 0.15 },
      })

      map.addLayer({
        id: 'areas-outline',
        type: 'line',
        source: 'areas',
        paint: { 'line-color': COLOR, 'line-width': 2 },
      })

      apartmentsData.forEach((apt) => {
        const popup = new maplibregl.Popup({ offset: 40 }).setHTML(`
          <img src="/${apt.image}" alt="Apartment" style="width:100%;height:140px;object-fit:cover;border-radius:4px;display:block;" />
          <div style="padding:8px 0 4px;">
            <div style="font-weight:600;font-size:15px;">€${apt.price.toLocaleString()}</div>
            <div style="font-size:13px;color:#555;">${apt.area} m²</div>
            <div style="font-size:12px;color:#444;margin-top:6px;line-height:1.4;">${apt.description}</div>
          </div>
        `)

        const marker = new maplibregl.Marker({ color: '#9900cc' })
          .setLngLat([apt.longitude, apt.latitude])
          .setPopup(popup)
          .addTo(map)
        const inner = marker.getElement().querySelector('[fill="#FFFFFF"]')
        if (inner) inner.setAttribute('fill', '#222222')
        markersRef.current.push({ marker, city: apt.city })
      })

      map.on('click', 'areas-fill', (e) => {
        e.originalEvent._handledByArea = true
        const name = e.features[0].properties.name
        setSelected((prev) => (prev === name ? null : name))
      })

      map.on('click', (e) => {
        if (!e.originalEvent._handledByArea) setSelected(null)
      })

      map.on('mouseenter', 'areas-fill', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'areas-fill', () => {
        map.getCanvas().style.cursor = ''
      })
    })

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    markersRef.current.forEach(({ marker, city }) => {
      const visible = !selected || city === selected
      marker.getElement().style.display = visible ? '' : 'none'
      if (!visible && marker.getPopup()?.isOpen()) marker.togglePopup()
    })

    map.setPaintProperty('areas-fill', 'fill-color', [
      'case', ['==', ['get', 'name'], selected ?? ''],
      COLOR_SELECTED,
      COLOR,
    ])
    map.setPaintProperty('areas-fill', 'fill-opacity', [
      'case', ['==', ['get', 'name'], selected ?? ''],
      0.35,
      0.15,
    ])
    map.setPaintProperty('areas-outline', 'line-color', [
      'case', ['==', ['get', 'name'], selected ?? ''],
      COLOR_SELECTED,
      COLOR,
    ])
  }, [selected])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}
