import test from 'node:test'
import assert from 'node:assert/strict'
import {scoreBid, splitCards, addRound, readPoints, totals, winner, isPair} from '../src/scoring.ts'

test('points accept western, Arabic and Persian digits', () => {
  for (const input of ['16','١٦','۱۶',' ١6 ']) assert.equal(readPoints(input),16)
  assert.equal(readPoints(''), 0)
  for (const input of ['-2','1.6','1e2','1500','١٢ا']) assert.equal(readPoints(input),null)
})
test('shortcuts and normal scores add up, undo removes a round', () => {
  const rounds = [[16,0],[0,26],[44,0],[8,8]]
  assert.deepEqual(totals(rounds),[68,34])
  assert.deepEqual(totals(rounds.slice(0,-1)),[60,26])
})
test('first to 152 with a lead wins', () => {
  assert.equal(winner([151,150]),null)
  assert.equal(winner([152,149]),0)
  assert.equal(winner([156,157]),1)
  assert.equal(winner([160,160]),null)
})
for (const team of [0, 1]) {
  test(`team ${team} wins on the round reaching or passing 152, never at 151`, () => {
    const pair = (leader, other) => team === 0 ? [leader, other] : [other, leader]
    let rounds = []
    for (const points of [pair(44,0), pair(44,0), pair(44,0), pair(19,7)]) {
      rounds = addRound(rounds, points)
      assert.equal(winner(totals(rounds)), null)
    }
    assert.deepEqual(totals(rounds), pair(151,7))
    for (const [points, expected] of [[pair(1,15), pair(152,22)], [pair(16,0), pair(167,7)]]) {
      const result = totals(addRound(rounds, points))
      assert.deepEqual(result, expected)
      assert.equal(winner(result), team)
    }
  })
}
test('ties at and above 152 keep the match open until a round breaks the tie', () => {
  let rounds = []
  for (let i = 0; i < 11; i++) rounds = addRound(rounds, [13,13])
  rounds = addRound(rounds, [9,9])
  assert.deepEqual(totals(rounds), [152,152])
  assert.equal(winner(totals(rounds)), null)
  rounds = addRound(rounds, [8,8])
  assert.deepEqual(totals(rounds), [160,160])
  assert.equal(winner(totals(rounds)), null)
  rounds = addRound(rounds, [6,10])
  assert.deepEqual(totals(rounds), [166,170])
  assert.equal(winner(totals(rounds)), 1)
})
test('a win blocks more rounds until the winning round is undone', () => {
  let rounds = []
  for (let i = 0; i < 3; i++) {
    rounds = addRound(rounds, [44,0])
    rounds = addRound(rounds, [0,44])
  }
  rounds = addRound(rounds, [20,6])
  assert.equal(winner(totals(rounds)), 0)
  rounds = addRound(rounds, [0,44])
  assert.equal(rounds.length, 7)
  assert.deepEqual(totals(rounds), [152,138])
  rounds = rounds.slice(0,-1)
  assert.equal(winner(totals(rounds)), null)
  rounds = addRound(rounds, [6,20])
  assert.deepEqual(totals(rounds), [138,152])
  assert.equal(winner(totals(rounds)), 1)
})
test('corrupt stored scores are rejected', () => {
  for (const p of [null, '44', [0], [5,'1'], [0,-1], [1,1,1]]) assert.equal(isPair(p),false)
  assert.equal(isPair([0,44]),true)
})

test('convert raw card points for either team', () => {
  assert.deepEqual(splitCards(67,'sun',0),[14,12])
  assert.deepEqual(splitCards(67,'sun',1),[12,14])
  assert.deepEqual(splitCards(67,'hukm',0),[7,9])
  assert.deepEqual(splitCards(67,'hukm',1),[9,7])
  assert.deepEqual(splitCards(65,'sun',0),[13,13])
  assert.deepEqual(splitCards(65,'hukm',0),[6,10])
  for (const [mode,max,total] of [['sun',130,26],['hukm',162,16]]) {
    for (let raw=0;raw<=max;raw++) {
      const [a,b]=splitCards(raw,mode,0)
      assert.equal(a+b,total)
      assert.deepEqual(splitCards(raw,mode,1),[b,a])
    }
    for (const bad of [-1,0.5,max+1]) assert.throws(()=>splitCards(bad,mode,0))
  }
})

test('buyer selection changes lost hands, exact ties stay split', () => {
  assert.deepEqual(scoreBid(67,'sun',0,0),[14,12])
  assert.deepEqual(scoreBid(67,'sun',0,1),[26,0])
  assert.deepEqual(scoreBid(63,'sun',0,0),[0,26])
  assert.deepEqual(scoreBid(65,'sun',0,1),[13,13])
  assert.deepEqual(scoreBid(81,'hukm',0,0),[8,8])
  assert.deepEqual(scoreBid(82,'hukm',0,1),[16,0])
  assert.deepEqual(scoreBid(96,'hukm',0,0),[9,7])
  assert.deepEqual(scoreBid(96,'hukm',0,null),[10,6])
  for(const [mode,max] of [['sun',130],['hukm',162]]) {
    for(let i=0;i<=max;i++) for(const buyer of [0,1]) {
      assert.deepEqual(scoreBid(i,mode,0,buyer),scoreBid(max-i,mode,1,buyer))
    }
  }
})
