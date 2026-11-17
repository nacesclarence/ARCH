const authPanel = document.getElementById("auth-panel");
const repositoryPanel = document.getElementById("repository-panel");
const authForm = document.getElementById("auth-form");
const authMessage = document.getElementById("auth-message");
const repositoryMessage = document.getElementById("repository-message");
const resultsContainer = document.getElementById("research-results");
const userLabel = document.getElementById("user-label");
const signOutButton = document.getElementById("sign-out-button");

let supabaseClient = null;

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

  supabaseClient = window.supabase.createClient(url, key);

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
  if (!supabaseClient) return;

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const button = document.getElementById("sign-in-button");
  button.disabled = true;
  setMessage(authMessage, "Signing in...");

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  button.disabled = false;

  if (error) setMessage(authMessage, error.message, "error");
});

document.getElementById("sign-up-button").addEventListener("click", async () => {
  if (!supabaseClient) return;

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  if (!email || password.length < 6) {
    setMessage(authMessage, "Enter a valid email and a password of at least 6 characters.", "error");
    return;
  }

  setMessage(authMessage, "Creating account...");
  const { data, error } = await supabaseClient.auth.signUp({ email, password });

  if (error) {
    setMessage(authMessage, error.message, "error");
  } else if (data.session) {
    setMessage(authMessage, "Account created.", "success");
  } else {
    setMessage(authMessage, "Account request created. Check your email if confirmation is enabled.", "success");
  }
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
