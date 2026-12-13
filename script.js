
document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("google-login");

  if (!button) {
    console.error("Google button not found!");
    return;
  }

  button.addEventListener("click", async () => {
    console.log("Google button clicked!");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "https://dangchat.vercel.app/"
      }
    });

    if (error) {
      alert(error.message);
    }
  });
});
