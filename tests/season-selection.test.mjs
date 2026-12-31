import assert from "node:assert/strict"
import test from "node:test"
import { evaluateTypeScript, readRepoFile } from "./helpers/typescript-source.mjs"
const { parseCatalog, resolveChoice, applyHistoryPolicy } = evaluateTypeScript(readRepoFile("components/arcade/season-selection.ts"))

const old = { id:"2026", name:"2026", status:"ended", queryEnabled:true }
const next = { ...old, id:"2027-s1", name:"S1", status:"active" }
test("no extra choice before launch, in the gap or after retirement", () => {
  for (const status of ["active","ended"]) {
    const catalog = parseCatalog({seasons:[{...old,id:"2025-s1"},{...old,id:"2025-s2"},{...old,status}, old, {...next,status:"scheduled"}, {...next,visible:false}, {...next,queryEnabled:false}]})
    assert.equal(catalog.options.length,1)
    assert.equal(catalog.defaultId,old.id)
    assert.equal(resolveChoice(catalog,old.id),"")
  }
  assert.equal(parseCatalog({seasons:[{...old,queryEnabled:false}]}).options.length,0)
  assert.throws(() => parseCatalog({}))
})
test("Hub default, old pin, disabled pin and split seasons", () => {
  const catalog = parseCatalog({defaultSeasonId:"2027-s2",seasons:[old,next,{...next,id:"2027-s2"}]})
  assert.equal(catalog.options.length,3)
  assert.equal(catalog.defaultId,"2027-s2")
  assert.equal(resolveChoice(catalog,"2026"),"2026")
  assert.equal(resolveChoice(catalog,"2025"),"")
})

test("history off follows the Hub default even with a saved old season", () => {
  const catalog = parseCatalog({ defaultSeasonId: next.id, seasons: [old, next] })
  const disabled = applyHistoryPolicy(catalog, false)
  assert.deepEqual(disabled.options.map(s => s.id), [next.id])
  assert.equal(resolveChoice(disabled, old.id), "")
  assert.equal(resolveChoice(applyHistoryPolicy(catalog, true), old.id), old.id)
})

test("facilitator settings keep 2026 keys and isolate each later season and profile", () => {
  const { participationScope, getFacilitatorParticipationStorageKey: key } =
    evaluateTypeScript(readRepoFile("components/arcade/facilitator-participation.ts"))
  const profile = "https://www.skills.google/public_profiles/a"
  const scoped = (season, url = profile) => key(participationScope(url, season))
  assert.equal(scoped("2026"), key(profile))
  assert.notEqual(scoped("2027-s1"), key(profile))
  assert.notEqual(scoped("2027-s1"), scoped("2027-s2"))
  assert.notEqual(scoped("2027-s1"), scoped("2027-s1", profile + "b"))
  assert.equal(scoped("2027-s1"), scoped("2027-s1", profile + "/"))
})
