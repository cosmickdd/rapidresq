import { useEffect, useRef } from 'react'

export default function useWebSocket(path, { onOpen, onMessage, onClose, protocols } = {}){
  const wsRef = useRef(null)

  useEffect(()=>{
    const scheme = (location.protocol === 'https:') ? 'wss' : 'ws'
    const host = location.host
    const url = `${scheme}://${host}${path}`
    let mounted = true

    try{
      const ws = protocols ? new WebSocket(url, protocols) : new WebSocket(url)
      wsRef.current = ws

      ws.onopen = (ev) => { if(mounted && onOpen) onOpen(ev) }
      ws.onmessage = (ev) => { if(!mounted) return
        try{ const data = JSON.parse(ev.data); if(onMessage) onMessage(data) }catch(e){ if(onMessage) onMessage(ev.data) }
      }
      ws.onclose = (ev) => { if(mounted && onClose) onClose(ev) }
      ws.onerror = (err) => { console.warn('WebSocket error', err) }
    }catch(e){ console.warn('WebSocket failed to connect', e) }

    return ()=>{
      mounted = false
      try{ if(wsRef.current) wsRef.current.close() }catch(e){}
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  const send = (obj)=>{
    try{ if(wsRef.current && wsRef.current.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(obj)) }
    catch(e){ console.warn('WebSocket send failed', e) }
  }

  return { send, ws: wsRef }
}
