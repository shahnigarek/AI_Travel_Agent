
function getPackageIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
}

function getPackageData(id) {
    return packagesData.find(pkg => pkg.id == id);
}

async function generatePackageContent(packageData) {
    if (!packageData || !packageData.destination) {
        console.error("generatePackageContent: missing packageData");
        return createMinimalAiContent(packageData);
    }

    const prompt = `System: You output ONLY valid JSON. No extra words.
User: Generate a detailed ${packageData.duration}-day tour package for "${packageData.destination}". 
Return only JSON with this structure:


{
  "overview": "...",
  "travelPlanOverview": "...",
  "departureTime": "08:00 AM",
  "returnTime": "07:00 PM",
  "included": [...],
  "excluded": [...],
  "itinerary": [
    {
      "day": 1,
      "title": "...",
      "time": "09:00 AM - 07:00 PM",
      "description": "...",
      "activities": [...],
      "mapLocation": {
         "lat": <required>,
         "lng": <required>,
         "name": "...",
         "description": "..."
      }
    }
  ],
  "ratings": { "overall": 4.9, "accommodation": 5, "transport": 5, "comfort": 5, "hospitality": 5, "food": 4.8 }
}

Important rules:
- ALWAYS provide mapLocation for each day.
- Coordinates MUST be real and accurate.
- Use specific real landmarks, foods, districts, markets, museums, viewpoints.
- Avoid generic phrases.
- Write descriptions professionally, like a real travel agency.
- Output strict JSON only.`;

    try {
        console.log("Calling Groq (DEBUG)...");
        const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_CONFIG.GROK_API_KEY}`
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are a strict JSON generator. Output ONLY JSON." },
                    { role: "user", content: prompt }
                ],
                temperature: 0.0,
                max_tokens: 1500
            })
        });

        if (!resp.ok) {
            const txt = await resp.text();
            console.error("Groq API returned non-OK:", resp.status, txt);
            return createMinimalAiContent(packageData);
        }

        const rawText = await resp.text();
        console.log("Raw AI response:", rawText);

        let parsed = null;
        try {
            const asJson = JSON.parse(rawText);
            if (asJson?.choices && asJson.choices.length) {
                const candidate = asJson.choices[0]?.message?.content ?? asJson.choices[0]?.text ?? null;
                if (candidate) {
                    parsed = tryExtractJson(candidate);
                } else {
                    parsed = asJson;
                }
            } else {
                parsed = asJson;
            }
        } catch (e) {
            parsed = tryExtractJson(rawText);
        }

        if (!parsed) {
            console.error("Failed to parse AI JSON. Returning minimal content.");
            return createMinimalAiContent(packageData);
        }

        if (!Array.isArray(parsed.itinerary) || parsed.itinerary.length === 0) {
            parsed.itinerary = [];
            for (let i = 1; i <= (packageData.duration || 1); i++) {
                parsed.itinerary.push(createGenericDay(i, packageData.destination, packageData.coords || { lat: 0, lng: 0 }));
            }
        }

        console.log("AI parsed content:", parsed);
        return parsed;

    } catch (err) {
        console.error("generatePackageContent error:", err);
        return createMinimalAiContent(packageData);
    }
}

function tryExtractJson(text) {
    if (!text || typeof text !== 'string') return null;
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first === -1 || last === -1 || last <= first) return null;
    const candidate = text.slice(first, last + 1);
    try {
        return JSON.parse(candidate);
    } catch (e) {
        const cleaned = candidate.replace(/```json|```/g, '').trim();
        try {
            return JSON.parse(cleaned);
        } catch (ee) {
            console.error("tryExtractJson failed:", ee);
            return null;
        }
    }
}

function createMinimalAiContent(packageData) {
    const days = packageData?.duration ? Number(packageData.duration) : 1;
    const itinerary = [];
    for (let i = 1; i <= days; i++) {
        itinerary.push(createGenericDay(i, packageData?.destination || "Destination", packageData?.coords || { lat: 0, lng: 0 }));
    }
    return {
        overview: `Tour of ${packageData?.destination || "destination"}.`,
        travelPlanOverview: `Daily flow across different neighborhoods.`,
        departureTime: "08:00 AM",
        returnTime: "07:00 PM",
        included: ["Accommodation", "Guide", "Transport"],
        excluded: ["Flights", "Tips"],
        itinerary,
        ratings: { overall: 4.5, accommodation: 4.5, transport: 4.5, comfort: 4.5, hospitality: 4.5, food: 4.0 }
    };
}

function createGenericDay(dayNum, destination, coords) {
    if (!dayNum || !destination || !coords) {
        throw new Error('Missing required parameters');
    }
    
    if (typeof dayNum !== 'number') {
        throw new Error('dayNum must be a number');
    }
    return {
        day: dayNum,
        title: `Day ${dayNum}: Exploring ${destination}`,
        time: '09:00 AM - 07:00 PM',
        description: `Discover the highlights and hidden gems of ${destination}. This day features a mix of cultural attractions, local cuisine, and authentic experiences.`,
        activities: [
            'Morning guided tour of main attractions',
            'Traditional lunch at local restaurant',
            'Afternoon cultural site visit',
            'Free time for shopping and exploration',
            'Evening dinner and entertainment'
        ],
        mapLocation: {
           lat: coords?.lat ?? 0,
    lng: coords?.lng ?? 0,
            name: destination,
            description: 'Main area of interest'
        }
    };
}

function getFallbackContent(packageData) {
    const days = packageData.duration || 3;
    const itinerary = [];
   
    const destinationAliases = {
        'paris': 'Paris, France',
        'paris hill': 'Paris, France',
        'paris hill tour': 'Paris, France',
        'lake garda': 'Lake Garda, Italy',
        'garda': 'Lake Garda, Italy',
        'rome': 'Rome, Italy',
        'amalfi': 'Amalfi Costa, Italy',
        'amalfi coast': 'Amalfi Costa, Italy',
        'amalfi costa': 'Amalfi Costa, Italy',
        'mount etna': 'Mount Etna, Sicily',
        'etna': 'Mount Etna, Sicily',
        'french riviera': 'French Riviera, France',
        'riviera': 'French Riviera, France',
        'nice': 'French Riviera, France',
        'monaco': 'French Riviera, France'
    };
    
    const destinationData = {
        'Paris, France': {
            coords: { lat: 48.8566, lng: 2.3522 },
            days: [
                {
                    title: 'Arrival & Iconic Landmarks Discovery',
                    time: '09:00 AM - 08:00 PM',
                    description: 'Begin your Parisian adventure with visits to the city\'s most iconic landmarks. Marvel at the engineering masterpiece of the Eiffel Tower, explore the world-renowned Louvre Museum, and stroll along the romantic Seine River.',
                    activities: [
                        'Guided tour of the Eiffel Tower with summit access',
                        'Lunch at Café de l\'Homme with Eiffel Tower views',
                        'Louvre Museum visit including Mona Lisa and Venus de Milo',
                        'Walk through Tuileries Garden',
                        'Seine River cruise at sunset',
                        'Dinner at Le Procope, Paris\' oldest restaurant'
                    ],
                    location: { lat: 48.8584, lng: 2.2945, name: 'Eiffel Tower & Trocadéro', description: 'Iconic iron tower and surrounding attractions' }
                },
                {
                    title: 'Historic Paris & Notre-Dame',
                    time: '08:30 AM - 07:30 PM',
                    description: 'Dive into medieval Paris with visits to historic Île de la Cité, the magnificent Notre-Dame Cathedral, and the charming Latin Quarter. Experience authentic Parisian culture in the city\'s oldest neighborhoods.',
                    activities: [
                        'Visit Notre-Dame Cathedral and its surroundings',
                        'Explore Sainte-Chapelle with its stunning stained glass',
                        'Traditional French lunch at Le Comptoir du Relais',
                        'Walk through the Latin Quarter and Boulevard Saint-Michel',
                        'Browse Shakespeare and Company bookstore',
                        'Evening at Panthéon and Luxembourg Gardens'
                    ],
                    location: { lat: 48.8530, lng: 2.3499, name: 'Notre-Dame & Île de la Cité', description: 'Historic heart of Paris' }
                },
                {
                    title: 'Montmartre & Sacré-Cœur',
                    time: '09:00 AM - 08:00 PM',
                    description: 'Experience the artistic soul of Paris in Montmartre. Visit the stunning Sacré-Cœur Basilica, walk the streets that inspired Van Gogh and Picasso, and enjoy breathtaking panoramic views of the city.',
                    activities: [
                        'Climb to Sacré-Cœur Basilica for panoramic city views',
                        'Explore Place du Tertre and watch street artists',
                        'Visit the Montmartre Museum',
                        'Lunch at La Maison Rose, the iconic pink restaurant',
                        'Walk through the historic Moulin Rouge district',
                        'Dinner and cabaret show at authentic French venue'
                    ],
                    location: { lat: 48.8867, lng: 2.3431, name: 'Montmartre & Sacré-Cœur', description: 'Artistic hilltop neighborhood' }
                },
                {
                    title: 'Versailles Palace Day Trip',
                    time: '08:00 AM - 07:00 PM',
                    description: 'Journey to the magnificent Palace of Versailles, the ultimate symbol of royal grandeur. Explore the opulent State Apartments, the famous Hall of Mirrors, and the sprawling French gardens.',
                    activities: [
                        'Skip-the-line entry to Palace of Versailles',
                        'Tour of the King\'s Grand Apartments',
                        'Walk through the legendary Hall of Mirrors',
                        'Lunch at Ore restaurant by Alain Ducasse',
                        'Explore the magnificent Palace gardens and fountains',
                        'Visit Marie Antoinette\'s Estate and Petit Trianon'
                    ],
                    location: { lat: 48.8049, lng: 2.1204, name: 'Palace of Versailles', description: 'Spectacular royal palace and gardens' }
                },
                {
                    title: 'Champs-Élysées & Arc de Triomphe',
                    time: '10:00 AM - 08:00 PM',
                    description: 'Discover the elegance of western Paris along the world-famous Champs-Élysées. Visit the Arc de Triomphe, enjoy luxury shopping, and experience the sophisticated atmosphere of the 8th arrondissement.',
                    activities: [
                        'Climb the Arc de Triomphe for 360° Paris views',
                        'Stroll down the Champs-Élysées avenue',
                        'Visit the Grand Palais and Petit Palais',
                        'Lunch at Ladurée for authentic French macarons',
                        'Shopping at Galeries Lafayette',
                        'Farewell dinner at Le Jules Verne in the Eiffel Tower'
                    ],
                    location: { lat: 48.8738, lng: 2.2950, name: 'Arc de Triomphe & Champs-Élysées', description: 'Grand avenue and triumphal arch' }
                }
            ]
        },
        'Lake Garda, Italy': {
            coords: { lat: 45.5898, lng: 10.6208 },
            days: [
                {
                    title: 'Arrival & Sirmione Exploration',
                    time: '10:00 AM - 07:00 PM',
                    description: 'Begin your Lake Garda adventure in the enchanting town of Sirmione. Explore the medieval Scaliger Castle, visit Roman ruins, and enjoy the thermal springs.',
                    activities: [
                        'Tour of Scaliger Castle (Rocca Scaligera)',
                        'Visit Grotte di Catullo Roman ruins',
                        'Lunch at Ristorante Al Pescatore with lake views',
                        'Stroll through Sirmione old town',
                        'Relax at Aquaria thermal spa',
                        'Sunset aperitivo by the lake'
                    ],
                    location: { lat: 45.4909, lng: 10.6065, name: 'Sirmione Peninsula', description: 'Historic lakeside town with castle' }
                },
                {
                    title: 'Malcesine & Monte Baldo Cable Car',
                    time: '09:00 AM - 08:00 PM',
                    description: 'Experience stunning alpine views with a cable car ride up Monte Baldo. Explore the charming medieval village of Malcesine and its impressive Scaliger Castle.',
                    activities: [
                        'Cable car ride to Monte Baldo summit (1,760m)',
                        'Hiking and panoramic mountain views',
                        'Descent and visit to Malcesine Castle',
                        'Traditional Italian lunch at Ristorante Vecchia Malcesine',
                        'Boat tour on Lake Garda',
                        'Evening in Malcesine harbor'
                    ],
                    location: { lat: 45.7656, lng: 10.8086, name: 'Malcesine & Monte Baldo', description: 'Mountain village and cable car' }
                },
                {
                    title: 'Limone sul Garda & Riva del Garda',
                    time: '09:30 AM - 07:30 PM',
                    description: 'Discover the picturesque lemon groves of Limone and the northern charm of Riva del Garda. Enjoy water sports and explore historic fortresses.',
                    activities: [
                        'Visit Limonaia del Castel lemon grove museum',
                        'Walk through Limone old town',
                        'Ferry to Riva del Garda',
                        'Lunch at Ristorante Belvedere',
                        'Tour of Torre Apponale and La Rocca fortress',
                        'Windsurfing or paddleboarding session'
                    ],
                    location: { lat: 45.8159, lng: 10.7924, name: 'Limone sul Garda', description: 'Picturesque town with lemon groves' }
                },
                {
                    title: 'Verona Day Trip',
                    time: '08:00 AM - 08:00 PM',
                    description: 'Visit the romantic city of Verona, home to Romeo and Juliet. Explore the ancient Roman Arena, medieval squares, and enjoy authentic Veronese cuisine.',
                    activities: [
                        'Tour of Verona Arena (Roman amphitheater)',
                        'Visit Juliet\'s House and balcony',
                        'Explore Piazza delle Erbe market square',
                        'Lunch at Osteria del Bugiardo',
                        'Walk along the Adige River',
                        'Aperitivo in Piazza Bra before return'
                    ],
                    location: { lat: 45.4384, lng: 10.9916, name: 'Verona City Center', description: 'Historic city of Romeo and Juliet' }
                },
                {
                    title: 'Gardone Riviera & Vittoriale',
                    time: '09:00 AM - 06:00 PM',
                    description: 'Explore the elegant Gardone Riviera and the extraordinary Vittoriale degli Italiani, former residence of poet Gabriele D\'Annunzio.',
                    activities: [
                        'Visit Vittoriale degli Italiani estate and gardens',
                        'Tour of the famous outdoor theater',
                        'André Heller Botanical Garden visit',
                        'Lunch at Villa Fiordaliso',
                        'Relax on Gardone waterfront',
                        'Farewell dinner with local wines'
                    ],
                    location: { lat: 45.6242, lng: 10.5671, name: 'Gardone Riviera', description: 'Elegant lakeside resort town' }
                }
            ]
        },
        'Rome, Italy': {
            coords: { lat: 41.9028, lng: 12.4964 },
            days: [
                {
                    title: 'Ancient Rome & Colosseum',
                    time: '09:00 AM - 07:00 PM',
                    description: 'Step back in time to Ancient Rome with visits to the iconic Colosseum, Roman Forum, and Palatine Hill.',
                    activities: [
                        'Skip-the-line Colosseum tour with arena floor access',
                        'Explore the Roman Forum',
                        'Lunch at Hostaria Romana',
                        'Visit Palatine Hill archaeological site',
                        'Walk through Circus Maximus',
                        'Evening at Capitoline Hill with sunset views'
                    ],
                    location: { lat: 41.8902, lng: 12.4922, name: 'Colosseum & Roman Forum', description: 'Ancient Rome\'s heart' }
                }
            ]
        },
        'Amalfi Costa, Italy': {
            coords: { lat: 40.6340, lng: 14.6027 },
            days: [
                {
                    title: 'Positano & Coastal Villages',
                    time: '09:00 AM - 08:00 PM',
                    description: 'Explore the stunning cliffside village of Positano with its colorful houses cascading down to the sea. Enjoy breathtaking coastal views and authentic Italian culture.',
                    activities: [
                        'Walking tour of Positano village',
                        'Visit Chiesa di Santa Maria Assunta',
                        'Beach time at Spiaggia Grande',
                        'Lunch at La Sponda with sea views',
                        'Boat trip along the coast',
                        'Sunset aperitivo at Franco\'s Bar'
                    ],
                    location: { lat: 40.6280, lng: 14.4849, name: 'Positano', description: 'Picturesque cliffside village' }
                },
                {
                    title: 'Amalfi Town & Ravello',
                    time: '08:30 AM - 07:30 PM',
                    description: 'Discover the historic town of Amalfi and the hilltop paradise of Ravello with its magnificent villas and gardens.',
                    activities: [
                        'Visit Amalfi Cathedral (Duomo di Amalfi)',
                        'Explore Amalfi Paper Museum',
                        'Drive to Ravello',
                        'Lunch at Rossellini\'s',
                        'Tour Villa Rufolo gardens',
                        'Visit Villa Cimbrone for Terrace of Infinity views'
                    ],
                    location: { lat: 40.6341, lng: 14.6026, name: 'Amalfi & Ravello', description: 'Historic coastal towns' }
                }
            ]
        },
        'Mount Etna, Sicily': {
            coords: { lat: 37.7510, lng: 14.9934 },
            days: [
                {
                    title: 'Mount Etna Volcano Exploration',
                    time: '08:00 AM - 06:00 PM',
                    description: 'Experience Europe\'s highest active volcano with a guided trek to the summit craters and exploration of ancient lava flows.',
                    activities: [
                        'Cable car ride to Rifugio Sapienza (2,500m)',
                        '4x4 jeep tour to summit area',
                        'Guided volcanic crater walk',
                        'Lunch at mountain refuge',
                        'Visit Silvestri Craters',
                        'Wine tasting at Etna winery'
                    ],
                    location: { lat: 37.7510, lng: 14.9934, name: 'Mount Etna Summit', description: 'Active volcano summit area' }
                },
                {
                    title: 'Taormina & Ancient Theater',
                    time: '09:00 AM - 07:00 PM',
                    description: 'Explore the charming hilltop town of Taormina with its ancient Greek theater and stunning views of Mount Etna and the Mediterranean.',
                    activities: [
                        'Visit Teatro Antico di Taormina',
                        'Walk along Corso Umberto',
                        'Lunch at Ristorante Al Duomo',
                        'Explore Isola Bella beach',
                        'Visit Palazzo Corvaja',
                        'Sunset from Piazza IX Aprile'
                    ],
                    location: { lat: 37.8526, lng: 15.2875, name: 'Taormina', description: 'Historic hilltop town' }
                }
            ]
        },
        'French Riviera, France': {
            coords: { lat: 43.7102, lng: 7.2620 },
            days: [
                {
                    title: 'Nice & Promenade des Anglais',
                    time: '09:00 AM - 08:00 PM',
                    description: 'Discover the beauty of Nice, the capital of the French Riviera, with its stunning waterfront promenade and charming old town.',
                    activities: [
                        'Walk along Promenade des Anglais',
                        'Explore Vieux Nice (Old Town)',
                        'Visit Marc Chagall Museum',
                        'Lunch at La Petite Maison',
                        'Climb Castle Hill for panoramic views',
                        'Evening at Nice Port and seafood dinner'
                    ],
                    location: { lat: 43.6961, lng: 7.2715, name: 'Nice Promenade', description: 'Famous seafront promenade' }
                },
                {
                    title: 'Monaco & Monte Carlo',
                    time: '09:00 AM - 07:00 PM',
                    description: 'Experience the glamour of Monaco with visits to the royal palace, famous casino, and luxurious yacht harbor.',
                    activities: [
                        'Visit Prince\'s Palace of Monaco',
                        'Explore Monaco Cathedral',
                        'Tour the Oceanographic Museum',
                        'Lunch at Café de Paris Monte-Carlo',
                        'Visit Casino de Monte-Carlo',
                        'Walk through exotic gardens'
                    ],
                    location: { lat: 43.7384, lng: 7.4246, name: 'Monte Carlo', description: 'Luxury district of Monaco' }
                },
                {
                    title: 'Cannes & Antibes',
                    time: '09:30 AM - 07:30 PM',
                    description: 'Discover the film festival city of Cannes and the historic town of Antibes with its Picasso Museum.',
                    activities: [
                        'Walk La Croisette in Cannes',
                        'Visit Palais des Festivals',
                        'Drive to Antibes',
                        'Lunch at Marché Provençal',
                        'Tour Picasso Museum',
                        'Explore Port Vauban superyacht marina'
                    ],
                    location: { lat: 43.5528, lng: 7.0174, name: 'Cannes', description: 'Famous film festival city' }
                }
            ]
        }
    };
    
    let destData = null;
    let destName = packageData.destination;
    
    console.log('🔍 Looking for destination:', destName);

    const lowerDestName = destName.toLowerCase().trim();
    if (destinationAliases[lowerDestName]) {
        destName = destinationAliases[lowerDestName];
        console.log('🔄 Using alias:', destName);
    }

    if (destinationData[destName]) {
        destData = destinationData[destName];
        console.log('✅ Exact match found:', destName);
    } else {

        for (const [key, value] of Object.entries(destinationData)) {
            const keyCity = key.split(',')[0].trim().toLowerCase();
            const destCity = destName.split(',')[0].trim().toLowerCase();
            
            console.log(`🔍 Comparing "${destCity}" with "${keyCity}"`);
            
            if (destCity.includes(keyCity) || keyCity.includes(destCity)) {
                destData = value;
                console.log('✅ Partial match found:', key);
                break;
            }
        }

        if (!destData) {
            for (const [alias, canonical] of Object.entries(destinationAliases)) {
                if (lowerDestName.includes(alias) || alias.includes(lowerDestName)) {
                    if (destinationData[canonical]) {
                        destData = destinationData[canonical];
                        console.log('✅ Alias match found:', canonical);
                        break;
                    }
                }
            }
        }
    }
    
    if (!destData) {
        console.log('⚠️ No match found for:', packageData.destination);
        console.log('📋 Available destinations:', Object.keys(destinationData));
    }

    if (destData && destData.days) {
        console.log(`✅ Using detailed itinerary with ${destData.days.length} unique days`);
        
        for (let i = 0; i < days && i < destData.days.length; i++) {
            const dayData = destData.days[i];
            itinerary.push({
                day: i + 1,
                title: `Day ${i + 1}: ${dayData.title}`,
                time: dayData.time,
                description: dayData.description,
                activities: dayData.activities,
                mapLocation: {
                    lat: dayData.location.lat,
                    lng: dayData.location.lng,
                    name: dayData.location.name,
                    description: dayData.location.description
                }
            });
        }

        for (let i = destData.days.length; i < days; i++) {
            itinerary.push(createGenericDay(i + 1, destName, destData.coords));
        }
    } else {
        console.log(' Using generic content for:', destName);
        const baseCoord = destData ? destData.coords : { lat: 0, lng: 0 };
        for (let i = 0; i < days; i++) {
            itinerary.push(createGenericDay(i + 1, destName, baseCoord));
        }
    }
    
    return {
        overview: `Embark on an extraordinary ${days}-day journey through ${packageData.destination}, where centuries of history meet modern sophistication. This ${packageData.category} experience has been carefully crafted to showcase the very best of this magnificent destination.`,
        travelPlanOverview: `Our expertly designed ${days}-day itinerary balances must-see attractions with authentic local experiences, allowing you to truly immerse yourself in ${packageData.destination}.`,
        departureTime: '08:00 AM',
        returnTime: '07:00 PM',
        included: [
            'Premium accommodation in carefully selected hotels',
            'Professional multilingual tour guide',
            'All entrance fees to museums and attractions',
            'Daily breakfast and selected meals',
            'Comfortable air-conditioned transportation',
            'Comprehensive travel insurance'
        ],
        excluded: [
            'International flight tickets',
            'Personal expenses and shopping',
            'Optional activities',
            'Alcoholic beverages',
            'Tips for guides and drivers'
        ],
        itinerary: itinerary,
        ratings: {
            overall: 4.8,
            accommodation: 5,
            transport: 4,
            comfort: 4,
            hospitality: 5,
            food: 4
        }
    };
}
function populatePage(packageData, aiContent) {
    document.getElementById('packageTitle').textContent = packageData.title;
    document.getElementById('packageDestination').textContent = packageData.destination;
    document.getElementById('packageImage').src = packageData.image;
    document.getElementById('tourDuration').textContent = `${packageData.duration} Days`;
    document.getElementById('reviewCount').textContent = `${packageData.rating} Reviews`;
    
    document.getElementById('overviewText').textContent = aiContent.overview;
    
    const tableBody = document.getElementById('detailsTableBody');
    tableBody.innerHTML = `
        <tr>
            <td>Destination</td>
            <td>${packageData.destination}</td>
        </tr>
        <tr>
            <td>Departure Required</td>
            <td>Yes Required</td>
        </tr>
        <tr>
            <td>Departure Time</td>
            <td>${aiContent.departureTime}</td>
        </tr>
        <tr>
            <td>Return Time</td>
            <td>${aiContent.returnTime}</td>
        </tr>
        <tr>
            <td>Included</td>
            <td>
                <ul class="table-list-included">
                    ${aiContent.included.map(item => `<li><i class='bx bx-check'></i> ${item}</li>`).join('')}
                </ul>
            </td>
        </tr>
        <tr>
            <td>Excluded</td>
            <td>
                <ul class="table-list-excluded">
                    ${aiContent.excluded.map(item => `<li><i class='bx bx-x'></i> ${item}</li>`).join('')}
                </ul>
            </td>
        </tr>
    `;
    
    document.getElementById('overallRating').textContent = aiContent.ratings.overall.toFixed(1);
    
    const categoryRatings = document.getElementById('categoryRatings');
    const categories = [
        { name: 'Accommodation', rating: aiContent.ratings.accommodation },
        { name: 'Transport', rating: aiContent.ratings.transport },
        { name: 'Comfort', rating: aiContent.ratings.comfort },
        { name: 'Hospitality', rating: aiContent.ratings.hospitality },
        { name: 'Food', rating: aiContent.ratings.food }
    ];
    
    categoryRatings.innerHTML = categories.map(cat => {
        const stars = Array.from({length: 5}, (_, i) => 
            i < cat.rating ? '<i class="bx bxs-star"></i>' : '<i class="bx bx-star"></i>'
        ).join('');
        
        return `
            <li>
                <strong>${cat.name}</strong>
                <ul class="r-rating">
                    <li>${stars}</li>
                </ul>
            </li>
        `;
    }).join('');
    
    document.getElementById('travelPlanOverview').textContent = aiContent.travelPlanOverview;
    
    const timeline = document.getElementById('itineraryTimeline');
    timeline.innerHTML = aiContent.itinerary.map(day => `
        <li>
            <div class="timeline-index">
                <div class="index-circle">
                    <h5>${String(day.day).padStart(2, '0')}</h5>
                </div>
            </div>
            <div class="timeline-content">
                <h5>${day.title}</h5>
                <strong>${day.time}</strong>
                <p>${day.description}</p>
                <ul>
                    ${day.activities.map(activity => `<li><i class="bx bx-check"></i>${activity}</li>`).join('')}
                </ul>
            </div>
        </li>
    `).join('');
    
    if (map) {
        updateMapWithItinerary(aiContent.itinerary, packageData);
    }
}

async function initializePage() {
    const packageId = getPackageIdFromURL();
    if (!packageId) return alert("No package selected!");

    const packageData = getPackageData(packageId);
    if (!packageData) return alert("Package not found!");

    document.getElementById("loadingOverlay").style.display = "flex";

    const aiContent = await generatePackageContent(packageData);
    populatePage(packageData, aiContent);

    document.getElementById("loadingOverlay").style.display = "none";
}

function getCurrentPackage() {
    const urlParams = new URLSearchParams(window.location.search);
    const packageId = parseInt(urlParams.get("id"));
    return packagesData.find(pkg => pkg.id === packageId);
}

function setupPriceCalculator() {
    const form = document.querySelector('.p-sidebar-form form');
    if (!form) return;

    const currentPackage = getCurrentPackage();
    if (!currentPackage) return;

    const ticketType = form.querySelectorAll('select')[0];
    const adultsSelect = form.querySelectorAll('select')[1];
    const childrenSelect = form.querySelectorAll('select')[2];
    const priceBox = document.getElementById('priceBox');

    function calculatePrice() {
        const adults = parseInt(adultsSelect.value) || 0;
        const children = parseInt(childrenSelect.value) || 0;
        const ticket = ticketType.value;

        let basePrice = currentPackage.price;
        let ticketExtra = 0;
        if (ticket === "1") ticketExtra = 20;
        if (ticket === "2") ticketExtra = 120;

        const total = (adults + children) * (basePrice + ticketExtra);
        priceBox.textContent = `Total Price: $${total}`;
    }

    ticketType.addEventListener("change", calculatePrice);
    adultsSelect.addEventListener("change", calculatePrice);
    childrenSelect.addEventListener("change", calculatePrice);
}

let map = null;
let markersLayer = null;

function initMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) return;

    map = L.map('map').setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    markersLayer = L.layerGroup().addTo(map);
}

function updateMapWithItinerary(itinerary, packageData) {
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    const bounds = [];

    const customIcon = L.divIcon({
        className: 'custom-map-marker',
        html: '<div style="background-color: #ff6b6b; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });

    itinerary.forEach((day, index) => {
        let lat, lng, locationName, description;

if (day.mapLocation && day.mapLocation.lat != null && day.mapLocation.lng != null)
 {
            lat = day.mapLocation.lat;
            lng = day.mapLocation.lng;
            locationName = day.mapLocation.name || day.title;
            description = day.mapLocation.description || day.description;
        } else {
            geocodeFromActivities(day, packageData.destination, index);
            return; 
        }

        const marker = L.marker([lat, lng], { icon: customIcon }).addTo(markersLayer);

        const popupContent = `
            <div style="font-family: Arial, sans-serif; min-width: 250px;">
                <h4 style="margin: 0 0 10px 0; color: #2c3e50; font-size: 16px; border-bottom: 2px solid #ff6b6b; padding-bottom: 5px;">
                    Day ${day.day}: ${day.title.replace(`Day ${day.day}: `, '')}
                </h4>
                <p style="margin: 8px 0; color: #555; font-size: 13px; line-height: 1.4;">
                    <strong>📍 Location:</strong> ${locationName}
                </p>
                <p style="margin: 8px 0; color: #666; font-size: 12px; line-height: 1.4;">
                    ${description}
                </p>
                <p style="margin: 8px 0; color: #555; font-size: 12px;">
                    <strong>⏰ Time:</strong> ${day.time}
                </p>
                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #eee;">
                    <p style="margin: 5px 0; font-size: 11px; color: #888;">
                        <strong>Today's Highlights:</strong>
                    </p>
                    <ul style="margin: 5px 0; padding-left: 18px; font-size: 11px; color: #666;">
                        ${day.activities.slice(0, 3).map(act => `<li>${act}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
        
        marker.bindPopup(popupContent, {
            maxWidth: 300,
            className: 'custom-popup'
        });

        bounds.push([lat, lng]);
    });

    if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 12 });
    }
}

async function geocodeFromActivities(day, destination, index) {
    const locations = day.activities
        .map(activity => extractLocationName(activity))
        .filter(loc => loc && loc.length > 3);

    if (locations.length === 0) return;

    for (const location of locations) {
        const query = `${location}, ${destination}`;
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
                {
                    headers: {
                        'User-Agent': 'TourX-Website'
                    }
                }
            );
            const data = await response.json();
            
            if (data && data[0]) {
                const lat = parseFloat(data[0].lat);
                const lng = parseFloat(data[0].lon);
                
                const customIcon = L.divIcon({
                    className: 'custom-map-marker',
                    html: `<div style="background-color: #ff6b6b; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${day.day}</div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 15]
                });

                const marker = L.marker([lat, lng], { icon: customIcon }).addTo(markersLayer);
                
                const popupContent = `
                    <div style="font-family: Arial, sans-serif; min-width: 250px;">
                        <h4 style="margin: 0 0 10px 0; color: #2c3e50; font-size: 16px;">
                            Day ${day.day}: ${day.title.replace(`Day ${day.day}: `, '')}
                        </h4>
                        <p style="margin: 8px 0; color: #666; font-size: 12px;">
                            ${day.description}
                        </p>
                        <p style="margin: 8px 0; color: #555; font-size: 12px;">
                            <strong>⏰ ${day.time}</strong>
                        </p>
                        <ul style="margin: 5px 0; padding-left: 18px; font-size: 11px; color: #666;">
                            ${day.activities.slice(0, 3).map(act => `<li>${act}</li>`).join('')}
                        </ul>
                    </div>
                `;
                
                marker.bindPopup(popupContent, { maxWidth: 300 });
                
                const currentBounds = map.getBounds();
                if (currentBounds.isValid()) {
                    currentBounds.extend([lat, lng]);
                    map.fitBounds(currentBounds, { padding: [60, 60], maxZoom: 12 });
                } else {
                    map.setView([lat, lng], 12);
                }
                
                break;
            }
            
            await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
            console.error('Geocoding error:', error);
        }
    }
}

function extractLocationName(activity) {
    const patterns = [
        /(?:visit|tour of|at|to|explore|in)\s+(?:the\s+)?([A-Z][^,.\n]+?)(?:\s*-|,|\.|$)/i,
        /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:Museum|Tower|Palace|Cathedral|Square|Park|Garden|Castle)/i,
    ];

    for (const pattern of patterns) {
        const match = activity.match(pattern);
        if (match && match[1]) {
            let location = match[1].trim();
            location = location.replace(/^(the|a|an)\s+/i, '');
            if (location.length > 3) {
                return location;
            }
        }
    }

    return null;
}

function setupBookingForm() {
    const bookingForm = document.querySelector('.p-sidebar-form form');
    
    if (bookingForm) {
        bookingForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const fullName = this.querySelector('input[placeholder="Your Full Name"]').value;
            const email = this.querySelector('input[placeholder="Your Email"]').value;
            const phone = this.querySelector('input[placeholder="Phone"]').value;
            const ticketType = this.querySelector('select').value;
            const adults = this.querySelectorAll('select')[1].value;
            const children = this.querySelectorAll('select')[2].value;
            const date = this.querySelector('input[name="check-in"]').value;
            const message = this.querySelector('textarea').value;
            
            if (!fullName || !email || !phone || !date) {
                alert('Please fill in all required fields!');
                return;
            }
            
            const packageTitle = document.getElementById('packageTitle').textContent;
            const packageDestination = document.getElementById('packageDestination').textContent;
            
            showBookingModal({
                name: fullName,
                email: email,
                phone: phone,
                package: packageTitle,
                destination: packageDestination,
                ticketType: ticketType,
                adults: adults,
                children: children,
                date: date
            });
            
            this.reset();
        });
    }
}

function showBookingModal(bookingData) {
    const modal = document.getElementById('bookingSuccessModal');
    const detailsBox = document.getElementById('bookingDetailsBox');
    
    detailsBox.innerHTML = `
        <p><strong>Name:</strong> ${bookingData.name}</p>
        <p><strong>Email:</strong> ${bookingData.email}</p>
        <p><strong>Phone:</strong> ${bookingData.phone}</p>
        <p><strong>Package:</strong> ${bookingData.package}</p>
        <p><strong>Destination:</strong> ${bookingData.destination}</p>
        <p><strong>Travel Date:</strong> ${bookingData.date}</p>
        <p><strong>Travelers:</strong> ${bookingData.adults} Adults, ${bookingData.children} Children</p>
    `;
    
    modal.style.display = 'flex';
}

function closeBookingModal() {
    const modal = document.getElementById('bookingSuccessModal');
    modal.style.display = 'none';
}

function setupPopularPackages() {
    const packageCards = document.querySelectorAll('.package-card-sm');
    packageCards.forEach(card => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
            const packageId = this.getAttribute('data-id');
            if (packageId) {
                window.location.href = `details.html?id=${packageId}`;
            }
        });
    });
}

window.closeBookingModal = closeBookingModal;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing page...');
    console.log('='.repeat(50));
    
    console.log('📚 Library Check:');
    console.log('  - jQuery loaded:', typeof $ !== 'undefined' ? '✅ YES' : '❌ NO');
    console.log('  - jQuery version:', typeof $ !== 'undefined' ? $.fn.jquery : 'N/A');
    console.log('  - jQuery UI loaded:', typeof $ !== 'undefined' && typeof $.fn.datepicker !== 'undefined' ? '✅ YES' : '❌ NO');
    console.log('  - Leaflet loaded:', typeof L !== 'undefined' ? '✅ YES' : '❌ NO');
    console.log('='.repeat(50));
    
    if (typeof $ === 'undefined') {
        console.error('❌ CRITICAL: jQuery is not loaded!');
        console.log('💡 Fix: Check your HTML file for this order:');
        console.log('   1. <script src="assets/js/jquery-3.6.0.min.js"></script>');
        console.log('   2. <script src="https://code.jquery.com/ui/1.13.2/jquery-ui.min.js"></script>');
        console.log('   3. <script src="assets/js/ai-content-generator.js"></script>');
    }
    
   
    initMap();
    initializePage();
    setupBookingForm();
    setupPriceCalculator();
    setupPopularPackages();
  
    const mapTab = document.getElementById('pills-contact-tab');
    if (mapTab) {
        mapTab.addEventListener('shown.bs.tab', function () {
            if (map) {
                setTimeout(() => map.invalidateSize(), 100);
            }
        });
    }
});

