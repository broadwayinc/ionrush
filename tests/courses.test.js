import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const physics = html.slice(html.indexOf('var trackX'), html.indexOf('// ---------- Canvas 2D'))
const race = new Function('localStorage', physics + '\nreturn {track, newShip, stepShip, splitWidth, jumpCueDistance, elementAt}')
const dt = 1 / 120

test('boost lasts 2.2 seconds after crossing a pad', () => {
  const {track,newShip,stepShip} = race({ionTrack:'orbital'})
  const [s,x] = track.pads[0]
  const ship = {...newShip(x), s, v:58}
  stepShip(ship,{axis:0},dt,dt)
  assert.equal(ship.boost,2.2)
})

for (const id of ['ember','carnival']) for (const direction of [-1,1]) test(id+' forks rejoin on side '+direction, () => {
  const {track,newShip,stepShip,splitWidth} = race({ionTrack:id})
  for (const [a,b] of track.forks) {
    const ship = {...newShip(direction*4), s:a-1, v:58}
    for (let i=1; ship.s<b+1 && i<1500; i++) {
      stepShip(ship,{axis:0,gas:true},dt,i*dt)
      assert.ok(Math.abs(ship.x-direction*(4+splitWidth(ship.s)))<1e-6)
    }
    assert.ok(ship.s>=b)
    assert.equal(ship.falls,0)
    assert.ok(ship.lastPad>a)
  }
})

for (const id of ['nova','cascade','ember','glacier','carnival']) {
  for (const mode of ['gas','cruise','boost','brake']) test(id+' at '+mode, () => {
    const {track,newShip,stepShip,jumpCueDistance} = race({ionTrack:id})
    const ship = newShip()
    const holes = track.gaps.filter(([edge]) => !track.ramps.some(r => r.end === edge))
    let launches=0, lands=0, jumps=0
    // Solo braking stress runs can take longer than the five-minute multiplayer clock.
    const limit = mode === 'brake' ? Math.max(300,track.length/14) : 300
    for (let i=1; !ship.done && i<=limit/dt; i++) {
      const next = track.barriers.find(([s])=>s>ship.s-6 && s<ship.s+110)
      const target = next ? (next[1]>=0 ? -5 : 5) : 0
      const axis = Math.max(-1,Math.min(1,(target-ship.x-ship.vx*.13)*.4))
      const [edge,landing] = holes.find(([s])=>s>ship.s) || []
      const jump = !ship.air && edge-ship.s < jumpCueDistance(ship.v,landing-edge)
      // Release the brake on approach to build enough speed to clear the opening.
      const approach = track.gaps.some(([edge,end])=>ship.s>edge-100 && ship.s<end+25)
      if (mode==='boost') ship.boost = 1
      stepShip(ship,{axis,jump,gas:mode==='gas',brake:mode==='brake' && !approach},dt,i*dt,event=>{
        if (event==='jump') jumps++
        if (event==='launch') launches++
        if (event==='land') lands++
      })
      assert.equal(ship.falls,0,'crashed at '+ship.s)
      assert.ok(ship.v<=track.maxSpeed && ship.y<=track.maxHeight,'speed '+ship.v+' height '+ship.y+' at '+ship.s)
    }
    assert.ok(ship.done)
    assert.equal(launches,track.ramps.length)
    assert.equal(jumps,holes.length)
    assert.equal(lands,launches+jumps)
    for (const {spring,end,gap} of track.ramps) {
      if (spring) assert.ok(Math.abs(track.point(end+gap)[1]-track.point(end)[1]-32)<1e-8)
    }
  })
}

for (const id of ['orbital','nova','ember','cascade','glacier','carnival']) {
  test(id+' blocker slows only the ship that hit it and stays cleared after a fall', () => {
    const {track,newShip,stepShip} = race({ionTrack:id})
    const [at,lane] = track.barriers[0]
    const ship = {...newShip(lane), s:at-2.5, v:63, boost:1, id:'pilot'}
    const rival = newShip(lane)
    stepShip(ship,{axis:0},dt,dt)
    assert.ok(ship.boxes.has(at))
    assert.equal(rival.boxes.size,0)
    assert.equal(ship.crash,0)
    assert.equal(ship.boost,0)
    assert.ok(ship.v<=7)
    ship.x = 16
    stepShip(ship,{axis:0},dt,2*dt)
    assert.ok(ship.crash>0)
    stepShip(ship,{axis:0},dt,3*dt)
    assert.ok(ship.y<0)
    for (let i=4; i<160 && ship.crash>0; i++) stepShip(ship,{axis:0},dt,i*dt)
    assert.equal(ship.crash,0)
    assert.equal(ship.s,ship.cp)
    assert.equal(ship.id,'pilot')
    assert.ok(ship.boxes.has(at))
  })
}

for (const id of ['orbital','nova','ember','cascade','glacier','carnival']) {
  test(id+' manual jump takes off and lands without a ramp', () => {
    const {newShip,stepShip} = race({ionTrack:id})
    const ship = newShip()
    const events = []
    const record = event => events.push(event)
    stepShip(ship,{axis:0,jump:true},dt,dt,record)
    assert.ok(ship.air && ship.y>0)
    for (let i=2; i<=120; i++) stepShip(ship,{axis:0},dt,i*dt,record)
    assert.deepEqual(events,['jump','land'])
    assert.equal(ship.air,false)
    assert.equal(ship.y,0)
  })
}

for (const id of ['nova','ember','cascade','glacier','carnival']) {
  test(id+' manual gaps require a jump and allow a clean retry', () => {
    const {track,newShip,stepShip,jumpCueDistance} = race({ionTrack:id})
    for (const [edge,landing] of track.gaps) {
      if (track.ramps.some(r=>r.end===edge)) continue
      assert.ok(!track.tunnels.some(([a,b])=>a<landing && b>edge))
      const ship = {...newShip(),s:edge-65,v:63}
      for (let i=1; i<=300 && !ship.crash; i++) stepShip(ship,{axis:0,gas:true},dt,i*dt)
      assert.equal(ship.falls,1,'missed gap at '+edge)
      while (ship.crash>0) stepShip(ship,{axis:0},dt,3)
      assert.ok(ship.s<edge && ship.s>=edge-60)
      for (let i=1; i<=500 && (ship.s<landing || ship.air); i++) {
        const jump = !ship.air && ship.s<edge && edge-ship.s<jumpCueDistance(ship.v,landing-edge)
        stepShip(ship,{axis:0,jump},dt,3+i*dt)
        assert.equal(ship.falls,1,'retry at '+edge)
      }
      assert.ok(ship.s>=landing && !ship.air)
    }
  })
}


test('carnival openings leave solid road at every fork, boost and restart point', () => {
  const {track} = race({ionTrack:'carnival'})
  assert.equal(track.id,'carnival')
  assert.equal(track.loops.length,3)
  assert.equal(track.twists.length,2)
  assert.equal(track.ramps.filter(r=>r.spring).length,2)
  assert.equal(track.ramps.filter(r=>!r.spring).length,4)
  const markers = [...track.resets,...track.checkpoints,...track.pads.map(([s])=>s),...track.barriers.map(([s])=>s)]
  for (const [i,[a,b]] of track.gaps.entries()) {
    assert.ok(b>a && b<track.length)
    assert.ok(!i || track.gaps[i-1][1]<a)
    for (const [start,end] of track.forks) assert.ok(b<start || a>end)
    for (const s of markers) assert.ok(s<a || s>b,'marker over a gap at '+s)
  }
})

test('carnival switches surfaces and only ice reduces steering response', () => {
  const {track,newShip,stepShip,elementAt} = race({ionTrack:'carnival'})
  assert.deepEqual(track.zones.map(([s])=>elementAt(s)),['fire','water','ice','fire'])
  function steer(s) {
    const ship = {...newShip(),s}
    stepShip(ship,{axis:1},dt,dt)
    return ship.vx
  }
  for (const [s,end,kind] of track.zones) {
    if (kind==='ice') assert.ok(steer(s)<steer(0))
    else assert.equal(steer(s),steer(0))
    assert.equal(steer(end+1),steer(0))
  }
})
