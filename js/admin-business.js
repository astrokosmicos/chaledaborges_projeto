import { WEEKDAYS } from "./config.js";
import { getState, syncBusiness } from "./storage.js";
import { updateBusiness } from "./auth.js";
import { applyBusiness } from "./business.js";
import { $, toast, digits } from "./utils.js";

export async function renderBusiness() {
  try {
    const business = await syncBusiness();

    $("adminName").value = business.name;
    $("adminTagline").value = business.tagline;
    $("adminAbout").value = business.about;
    $("adminEta").value = business.eta;
    $("adminWhatsapp").value = business.whatsapp;
    $("adminOpen").value = business.schedule.open;
    $("adminClose").value = business.schedule.close;

    $("adminDays").innerHTML = WEEKDAYS.map(
      (name, day) => `
      <label class="check">
        <input type="checkbox" value="${day}"
          ${business.schedule.days.includes(day) ? "checked" : ""}>
        ${name.slice(0, 3)}
      </label>`
    ).join("");

    applyBusiness();

  } catch (error) {
    console.error(error);
    toast("Não foi possível carregar as informações.");
  }
}

export function initBusiness() {
  $("saveBusiness").addEventListener("click", async () => {
    const button = $("saveBusiness");

    if (button.disabled) return;

    const days = [
      ...document.querySelectorAll("#adminDays input:checked")
    ].map(i => Number(i.value));

    const open = $("adminOpen").value;
    const close = $("adminClose").value;

    if (!open || !close || open >= close) {
      return toast("Informe horários de funcionamento válidos.");
    }

    const business = {
      name: $("adminName").value.trim() || "Chalé da Borges",
      tagline: $("adminTagline").value.trim(),
      about: $("adminAbout").value.trim(),
      eta: $("adminEta").value.trim(),
      whatsapp: digits($("adminWhatsapp").value),
      schedule: { days, open, close }
    };

    button.disabled = true;

    try {
      await updateBusiness(business);

      getState().business = business;

      applyBusiness();

      toast("Informações salvas com sucesso!");

    } catch (error) {
      console.error(error);
      toast(error.message || "Erro ao salvar informações.");

    } finally {
      button.disabled = false;
    }
  });
}