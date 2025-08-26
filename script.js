document.addEventListener("DOMContentLoaded", () => {
  const API_KEY = "265546c729f946eadae11892eb398cdf";
  const API_URL = "https://api.aviationstack.com/v1/flights";
  //state management

  let currentView = "search";
  let currentFetchedFlights = [];
  let favorites = JSON.parse(localStorage.getItem("flightFavorites")) || [];

  // DOM elements
  const tabSearch = document.getElementById("tabSearch");
  const tabFavorites = document.getElementById("tabFavorites");
  const searchPanel = document.getElementById("search-panel");
  const favoritesCountEl = document.getElementById("favorites-count");
  const favoritesPanel = document.getElementById("favorites-panel");


  const tabFlightNumber = document.getElementById("tabFlightNumber");
  const tabRoute = document.getElementById("tabRoute");
  const tabFlightNumberSearch = document.getElementById(
    "tabFlightNumberSearch"
  );
  // const flight_iata = document.getElementById('flight_iata');

  const searchFlightBtn = document.getElementById("searchFlightBtn");
  const routeSearch = document.getElementById("routeSearch");
  // const dep_iata = document.getElementById('dep_iata');
  // const arr_iata = document.getElementById('arr_iata');
  const searchRouteBtn = document.getElementById("searchRouteBtn");

  const resultsContainer = document.getElementById("results");
  const loader = document.getElementById("loader");
  const messageEl = document.getElementById("message");
  const filterSection = document.getElementById("filter-section");
  const statusFilter = document.getElementById("status-filter");



  updateFavoritesCount();
  if(favorites.length > 0){
    favoritesPanel.innerHTML = '<p class="text-center text-gray-500"> Click the Favorites tab to see your saved flights</p>'
  }

  //Events Listener
  tabSearch.addEventListener("click", () => switchMainView("search"));
  tabFavorites.addEventListener("click", () => switchMainView("favorites"));

  tabFlightNumber.addEventListener("click", () => switchSearchTab("flight"));
  tabRoute.addEventListener("click", () => switchSearchTab("route"));

  searchFlightBtn.addEventListener("click", () => {
    const flightData = document.getElementById("flight_iata").value.trim();
    if (!flightData) {
      displayMessage("Please enter a flight IATA number.", "error");
      return;
    }
    fetchFlights({ flight_iata: flightData });
  });

  searchRouteBtn.addEventListener("click", () => {
    const depIata = document.getElementById("dep_iata").value.trim();
    const arrIata = document.getElementById("arr_iata").value.trim();

    if (!depIata || !arrIata) {
      displayMessage(
        "Please enter both the departure and arrival IATA numbers.",
        "error"
      );
      return;
    }
    fetchFlights({ dep_iata: depIata, arr_iata: arrIata });
  });

  statusFilter.addEventListener("change",renderResults);

  function switchMainView(view) {
    currentView = view;
    if (view == "search") {
      tabSearch.classList.add("active");
      tabFavorites.classList.remove("active");
      searchPanel.classList.remove("hidden");
    } else if(view == "favorites"){
      tabSearch.classList.remove("active");
      tabFavorites.classList.add("active");
      searchPanel.classList.add("hidden");
      fetchFavoriteFlight();
    }
  }

  function switchSearchTab(tab) {
    if (tab == "flight") {
      tabFlightNumber.classList.add("active");
      tabFlightNumberSearch.classList.remove("hidden");

      tabRoute.classList.remove("active");
      routeSearch.classList.add("hidden");
    } else {
      tabFlightNumber.classList.remove("active");
      tabFlightNumberSearch.classList.add("hidden");

      tabRoute.classList.add("active");
      routeSearch.classList.remove("hidden");
    }
  }

  async function fetchFlights(params) {
    clearResults();
    const queryParams = new URLSearchParams({
      access_key: API_KEY,
      ...params,
    }).toString();
    try {
      const response = await fetch(`${API_URL}?${queryParams}`);
      if (!response.ok)
        throw new Error(`HTTP error! Status:${response.status}`);
      const data = await response.json();
      if (data.error)
        throw new Error(data.error.info || "An API error occured.");

      if (params.flight_iata && data.data && data.data.length > 0) {
        currentFetchedFlights = [data.data[0]];
      } else {
        currentFetchedFlights = data.data || [];
      }

      if (currentFetchedFlights.length > 0) {
        renderResults();
        filterSection.classList.remove("hidden");
      } else {
        displayMessage(
          "No flights were found for your search criteria.",
          "info"
        );
        filterSection.classList.add("hidden");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      displayMessage(`Error:${error.message}.`, `error`);
    } finally {
      showLoader(false);
    }
  }

  function showLoader(show) {
    loader.style.display = show ? "flex" : "none";
    if (show){
      messageEl.classList.add("hidden"); 
    }
  }

  function clearResults() {
    resultsContainer.innerHTML = "";
  }
  function displayMessage(message, type = "info") {
    clearResults();
    const colorClass =
      type == "error" ? "text-red-500" : "text-gray-500 dark:text-gray-400";
    resultsContainer.innerHTML = `
        <div id="message" class="text-center py-10"> <p class="${colorClass}>${message}"</p></div>`;
  }

  function renderResults() {
    const filterValue = statusFilter.value;
    let flightsToDisplay = currentFetchedFlights;

    if (filterValue !== "all") {
      flightsToDisplay = currentFetchedFlights.filter((flight) => {
        if (filterValue === "delayed") {
          return (
            flight.flight_status === "delayed" ||
            (flight.departure && flight.departure.delay > 0) ||
            (flight.arrival && flight.arrival.delay > 0)
          );
        }
        return flight.flight_status === filterValue;
      });
    }

    if (flightsToDisplay.length > 0) {
      displayFlights(flightsToDisplay);
    } else if (currentFetchedFlights.length > 0) {
      displayMessage("No fligth matched the current filter.", "info");
    } else if (currentView === "search") {
      displayMessage("Enter flight details to begin your search.", "info");
    }
  }

  function displayFlights(flights) {
    clearResults();
    if (flights.length === 0) {
      displayMessage("No flights to display.", "info");
    }
    flights.forEach((flight) => {
      const flightCard = createFlightCard(flight);
      resultsContainer.appendChild(flightCard);
    });
  }

  async function fetchFavoriteFlight(){
    if(favorites.length === 0){
        displayMessage("You have no favorite flights yet.","info");
        return;
    }
    showLoader(true);
    clearResults();
    const favoriteFlightsData = [];
    for(const iata of favorites){
      try{
        const response = await fetch(`${API_URL}?access_key=${API_KEY}&flight_iata=${iata}`);
      
        if(!response.ok){
          console.error( `Failed to fetch favorite flight ${iata}`);
          continue;
        }
        const data = await response.json();
        if(data && data.data && data.data.length > 0){
          favoriteFlightsData.push(data.data[0])
        }
      }catch(error){
        console.error(`Error fetching favorites flight ${iata}:`,error);
      }
    }

    if(favoriteFlightsData.length > 0){
      displayFlights(favoriteFlightsData);
    }else{
      displayMessage("Could not retrive details for favorite flights.They may no longer be active.","info");
    }
    showLoader(false)
 } 

  function createFlightCard(flight) {
    const flightCard = document.createElement("div");
    flightCard.className = "flight-card bg-white p-6 round-2xl shadow-md";

    const {
      departure,
      arrival,
      airline,
      flight: flightInfo,
      flight_status,
    } = flight;
    const flightIata = flightInfo.iata || flightInfo.number;
    const isFavorited = favorites.includes(flightIata);

    const status = flight_status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
    const statusColor = {
        'scheduled': 'bg-blue-100 text-blue-800',
        'en-route': 'bg-green-100 text-green-800',
        'landed': 'bg-purple-100 text-purple-800',
        'cancelled': 'bg-red-100 text-red-800',
        'delayed': 'bg-yellow-100 text-yellow-800',
    }[flight_status] || 'bg-gray-100 text-gray-800';

    const formatTime = (dateString) => dateString ? new Date(dateString).toLocaleTimeString([], {hour: "2-digit",minute: "2-digit",hour12: true,}) : "N/A";

    flightCard.innerHTML = `
        <div class="flex justify-between items-start mb-4 border-b border-gray-200 pb-4">
            <div>
                <p class="text-lg font-bold text-gray-800">${
                  airline.name || "N/A"
                }</p>
                <p class="text-sm  text-gray-500">Flight ${flightIata}</p>
            </div>
            <div class="">
                <span class="text-sm font-semibold px-3 py-1 rounded-full ${statusColor} "> ${status}</span>
                <button class="heart-icon ${isFavorited ? "favorited" : ""}" data-iata="${flightIata}">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 016.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z"/></svg>
                </button>
            </div>
        </div>   
        <div class="grid grid-cols-3 items-center text-center my-4">
            <div class="text-left">
                <p class="text-2xl font-bold">${departure.iata}</p>
                <p class="text-sm text-gray-600 truncate">${departure.airport || 'N/A'}</p>
            </div>
             <div class="text-gray-400">
                <svg class="h-8 w-8 mx-auto" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.428A1 1 0 009.5 16.571V11a1 1 0 112 0v5.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"/></svg>
            </div>
            <div class="text-right">
                <p class="text-2xl font-bold">${arrival.iata}</p>
                <p class="text-sm text-gray-600 truncate">${arrival.airport || 'N/A'}</p>
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 pt-4 border-t border-gray-200">
            <div class="space-y-2">
                <h4 class="font-semibold text-gray-700">Departure</h4>
                <p class="text-sm"><strong>Time:</strong> ${formatTime(departure.scheduled)} (Est: ${formatTime(departure.estimated)})</p>
                <p class="text-sm"><strong>Terminal/Gate:</strong> ${departure.terminal || 'N/A'} / ${departure.gate || 'N/A'}</p>
                <p class="text-sm"><strong>Delay:</strong> <span class="${departure.delay ? 'text-red-500 font-semibold' : ''}">${departure.delay ? `${departure.delay} min` : "No Delay"}</span></p>
            </div>
            <div class="space-y-2">
                <h4 class="font-semibold text-gray-700">Arrival</h4>
                <p class="text-sm"><strong>Time:</strong> ${formatTime(arrival.scheduled)} (Est: ${formatTime(arrival.estimated)})</p>
                <p class="text-sm"><strong>Terminal/Gate:</strong> ${arrival.terminal || 'N/A'} / ${arrival.gate || 'N/A'}</p>
                <p class="text-sm"><strong>Delay:</strong> <span class="${arrival.delay ? 'text-red-500 font-semibold' : ''}">${arrival.delay ? `${arrival.delay} min` : "No Delay"}</span></p>
            </div>
        </div>
        `;

        const heartButton = flightCard.querySelector(".heart-icon");
        heartButton.addEventListener("click",(e)=>{
            e.stopPropagation();
            toggleFavorite(flightIata,heartButton);
        })

    return flightCard;
  }

  function toggleFavorite(flightIata,button){
    const index = favorites.indexOf(flightIata);
    const wasUnfavorited = index >-1;

    if(wasUnfavorited){
        favorites.splice(index,1);
        button.classList.remove("favorited")
    }else{
        favorites.push(flightIata);
        button.classList.add("favorited")
    }

    localStorage.setItem("flightFavorites", JSON.stringify(favorites));
    updateFavoritesCount();

    if(currentView === "favorites" && wasUnfavorited){
        fetchFavoriteFlight();
    }
  }

  function updateFavoritesCount(){
    favoritesCountEl.textContent = favorites.length;
  }
});