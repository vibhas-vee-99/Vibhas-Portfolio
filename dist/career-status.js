// Edit this line to update the portfolio badge. Use "" to hide it.
const careerStatus = "Open to work";

if (careerStatus.trim()) {
  const label = document.querySelector("#career-status-text");
  label.textContent = careerStatus.trim();
  label.closest(".career-status").hidden = false;
}
