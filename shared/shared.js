const loginForm = document.querySelector("#login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = document.querySelector("#login-error");
    error.textContent = "";
    const username = document.querySelector("#username").value.trim();
    const password = document.querySelector("#password").value;
    try {
      const response = await fetch("/api/login", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({username, password})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      window.location.href = result.redirect;
    } catch (err) {
      error.textContent = err.message;
    }
  });
}
