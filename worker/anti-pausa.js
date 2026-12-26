// Una volta al giorno fa una piccola richiesta a Supabase, per non farlo andare in pausa.
// La chiave e' quella pubblica del sito: senza accesso non vede nessuna partita.
const URL_DB = "https://hvkrelczhrntnvxksiee.supabase.co/rest/v1/games?select=id&limit=1";
const CHIAVE = "sb_publishable_UHE5aYyEubz-opjNI0MOHQ_AX8qQseh";

export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
  async scheduled() {
    const r = await fetch(URL_DB, { headers: { apikey: CHIAVE } });
    if (!r.ok) throw new Error("Supabase ha risposto " + r.status);
    console.log("anti-pausa ok");
  }
};
