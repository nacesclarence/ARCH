const authPanel = document.getElementById("auth-panel");
const repositoryPanel = document.getElementById("repository-panel");
const authForm = document.getElementById("auth-form");
const authMessage = document.getElementById("auth-message");
const repositoryMessage = document.getElementById("repository-message");
const resultsContainer = document.getElementById("research-results");
const userLabel = document.getElementById("user-label");
const signOutButton = document.getElementById("sign-out-button");

let supabaseClient = null;
let authMode = "signin";

const authStorage = {
  getItem: (key) => (document.getElementById("remember-me").checked ? localStorage : sessionStorage).getItem(key),
  setItem: (key, value) => (document.getElementById("remember-me").checked ? localStorage : sessionStorage).setItem(key, value),
  removeItem: (key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};

function updateAuthMode(mode) {
  authMode = mode;
  const isSignIn = mode === "signin";
  document.getElementById("auth-eyebrow").textContent = isSignIn
    ? "Please enter your details to sign in"
    : "Create your account to get started";
  document.getElementById("auth-title").textContent = isSignIn ? "Welcome Back!" : "Create Account";
  document.getElementById("sign-in-button").textContent = isSignIn ? "Sign In" : "Sign Up";
  document.getElementById("password").autocomplete = isSignIn ? "current-password" : "new-password";
  document.getElementById("forgot-password").hidden = !isSignIn;
  document.getElementById("auth-switch-copy").innerHTML = isSignIn
    ? 'New to ARCH? <button id="switch-auth-mode" class="text-link" type="button">Create an account</button>'
    : 'Already have an account? <button id="switch-auth-mode" class="text-link" type="button">Sign in</button>';
  document.getElementById("switch-auth-mode").addEventListener("click", () => {
    updateAuthMode(isSignIn ? "signup" : "signin");
    setMessage(authMessage, "");
  });
  setMessage(authMessage, "");
}

function setMessage(element, message, type = "") {
  element.textContent = message;
  element.className = `message ${type}`.trim();
}

function showSignedOut(message = "") {
  authPanel.hidden = false;
  repositoryPanel.hidden = true;
  signOutButton.hidden = true;
  userLabel.textContent = "";
  setMessage(authMessage, message);
}

function showSignedIn(user) {
  authPanel.hidden = true;
  repositoryPanel.hidden = false;
  signOutButton.hidden = false;
  userLabel.textContent = user.email || "Signed in";
  loadFilterOptions();
  loadResearch();
}

async function initializeARCH() {
  const url = window.ARCH_SUPABASE_URL;
  const key = window.ARCH_SUPABASE_PUBLISHABLE_KEY;

  if (!window.supabase || !url || !key || url.includes("PASTE_") || key.includes("PASTE_")) {
    showSignedOut("Setup needed: add your Supabase Project URL and publishable key in js/supabase-config.js.");
    return;
  }

  supabaseClient = window.supabase.createClient(url, key, {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    showSignedOut(`Could not check your session: ${error.message}`);
    return;
  }

  if (data.session?.user) showSignedIn(data.session.user);
  else showSignedOut();

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    if (session?.user) showSignedIn(session.user);
    else showSignedOut();
  });
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) {
    setMessage(authMessage, "Connect ARCH to Supabase first by adding your project URL and publishable key.", "error");
    return;
  }

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const button = document.getElementById("sign-in-button");
  button.disabled = true;
  setMessage(authMessage, authMode === "signin" ? "Signing in..." : "Creating your account...");

  let result;
  if (authMode === "signin") {
    result = await supabaseClient.auth.signInWithPassword({ email, password });
  } else {
    result = await supabaseClient.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
  }
  button.disabled = false;

  if (result.error) {
    setMessage(authMessage, result.error.message, "error");
  } else if (authMode === "signup" && !result.data.session) {
    setMessage(authMessage, "Account created. Check your email to confirm your account before signing in.", "success");
  } else if (authMode === "signup") {
    setMessage(authMessage, "Your account has been created.", "success");
  }
});

document.getElementById("switch-auth-mode").addEventListener("click", () => updateAuthMode("signup"));

document.getElementById("forgot-password").addEventListener("click", async () => {
  if (!supabaseClient) {
    setMessage(authMessage, "Connect ARCH to Supabase first.", "error");
    return;
  }
  const email = document.getElementById("email").value.trim();
  if (!email) {
    setMessage(authMessage, "Enter your email address first, then select Forgot Password.", "error");
    document.getElementById("email").focus();
    return;
  }
  setMessage(authMessage, "Sending password reset email...");
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  if (error) setMessage(authMessage, error.message, "error");
  else setMessage(authMessage, "If an account exists for that email, a password reset link will be sent.", "success");
});

document.getElementById("google-sign-in-button").addEventListener("click", async () => {
  if (!supabaseClient) {
    setMessage(authMessage, "Connect ARCH to Supabase first.", "error");
    return;
  }
  setMessage(authMessage, "Redirecting to Google...");
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) setMessage(authMessage, error.message, "error");
});

document.getElementById("menu-toggle").addEventListener("click", () => {
  const menu = document.getElementById("header-menu");
  const isOpen = !menu.hidden;
  menu.hidden = isOpen;
  document.getElementById("menu-toggle").setAttribute("aria-expanded", String(!isOpen));
});

signOutButton.addEventListener("click", async () => {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) setMessage(authMessage, error.message, "error");
});

document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  loadResearch();
});

["strand-filter", "year-filter", "category-filter"].forEach((id) => {
  document.getElementById(id).addEventListener("change", loadResearch);
});

document.getElementById("clear-filters").addEventListener("click", () => {
  document.getElementById("search-input").value = "";
  document.getElementById("strand-filter").value = "";
  document.getElementById("year-filter").value = "";
  document.getElementById("category-filter").value = "";
  loadResearch();
});

async function loadFilterOptions() {
  if (!supabaseClient) return;

  const { data, error } = await supabaseClient
    .from("research")
    .select("academic_year, category")
    .eq("status", "approved");

  if (error) {
    setMessage(repositoryMessage, `Could not load filters: ${error.message}`, "error");
    return;
  }

  populateSelect("year-filter", [...new Set(data.map(row => row.academic_year).filter(Boolean))].sort().reverse(), "All years");
  populateSelect("category-filter", [...new Set(data.map(row => row.category).filter(Boolean))].sort(), "All categories");
}

function populateSelect(id, values, firstLabel) {
  const select = document.getElementById(id);
  const previous = select.value;
  select.replaceChildren();

  const first = document.createElement("option");
  first.value = "";
  first.textContent = firstLabel;
  select.appendChild(first);

  values.forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });

  if (values.includes(previous)) select.value = previous;
}

async function loadResearch() {
  if (!supabaseClient) return;

  setMessage(repositoryMessage, "Loading research...");
  resultsContainer.replaceChildren();

  let query = supabaseClient
    .from("research")
    .select("id, title, abstract, authors, strand, category, academic_year, keywords, document_path")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(100);

  const searchTerm = document.getElementById("search-input").value.trim();
  const strand = document.getElementById("strand-filter").value;
  const year = document.getElementById("year-filter").value;
  const category = document.getElementById("category-filter").value;

  if (searchTerm) {
    query = query.textSearch("search_document", searchTerm, { type: "websearch", config: "english" });
  }
  if (strand) query = query.eq("strand", strand);
  if (year) query = query.eq("academic_year", year);
  if (category) query = query.eq("category", category);

  const { data, error } = await query;

  if (error) {
    setMessage(repositoryMessage, `Search error: ${error.message}. Check your database setup and RLS policies.`, "error");
    document.getElementById("result-count").textContent = "Search unavailable";
    return;
  }

  document.getElementById("result-count").textContent = `${data.length} ${data.length === 1 ? "study" : "studies"}`;
  setMessage(repositoryMessage, "");

  if (!data.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No approved research matched your search. Try another keyword or clear some filters.";
    resultsContainer.appendChild(empty);
    return;
  }

  data.forEach(renderResearchCard);
}

function renderResearchCard(paper) {
  const card = document.createElement("article");
  card.className = "research-card";

  const meta = document.createElement("div");
  meta.className = "card-meta";
  [paper.strand, paper.category, paper.academic_year].filter(Boolean).forEach(value => {
    const tag = document.createElement("span");
    tag.className = "pill";
    tag.textContent = value;
    meta.appendChild(tag);
  });

  const title = document.createElement("h3");
  title.textContent = paper.title;

  const authors = document.createElement("p");
  authors.className = "card-authors";
  authors.textContent = paper.authors ? `By ${paper.authors}` : "Authors not listed";

  const abstract = document.createElement("p");
  abstract.className = "card-abstract";
  abstract.textContent = paper.abstract || "No abstract has been added yet.";

  const actions = document.createElement("div");
  actions.className = "card-actions";

  if (paper.document_path) {
    const viewButton = document.createElement("button");
    viewButton.className = "button button-secondary";
    viewButton.type = "button";
    viewButton.textContent = "Open document";
    viewButton.addEventListener("click", () => openResearchDocument(paper.document_path));
    actions.appendChild(viewButton);
  }

  card.append(meta, title, authors, abstract, actions);
  resultsContainer.appendChild(card);
}

async function openResearchDocument(path) {
  // The research-documents bucket must be PRIVATE.
  const { data, error } = await supabaseClient.storage
    .from("research-documents")
    .createSignedUrl(path, 60);

  if (error) {
    setMessage(repositoryMessage, `Could not open document: ${error.message}`, "error");
    return;
  }

  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}

initializeARCH();
