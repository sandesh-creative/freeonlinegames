/* one clue per Hangman word, English | Hindi. Words come from words.js */
window.CLUES = {};
`ELEPHANT|The largest land animal, with a trunk|ज़मीन का सबसे बड़ा जानवर, इसकी सूंड होती है
GIRAFFE|Very long neck, eats leaves from tall trees|बहुत लंबी गर्दन, ऊंचे पेड़ों के पत्ते खाता है
KANGAROO|Jumps along and carries its baby in a pouch|उछलकर चलता है और बच्चे को पेट की थैली में रखता है
DOLPHIN|A clever sea animal that loves to leap|समंदर का समझदार जीव, पानी से बाहर उछलता है
PENGUIN|A black and white bird that cannot fly|काला-सफ़ेद पक्षी जो उड़ नहीं सकता, बर्फ़ में रहता है
CHEETAH|The fastest runner on land|ज़मीन पर सबसे तेज़ दौड़ने वाला जानवर
GORILLA|The biggest ape, beats its chest|सबसे बड़ा वानर, अपनी छाती पीटता है
OCTOPUS|Lives in the sea and has eight arms|समंदर में रहता है, इसकी आठ भुजाएं होती हैं
RABBIT|Long ears, loves carrots|लंबे कान वाला, गाजर का शौकीन
TURTLE|Slow, and carries its house on its back|धीरे चलता है, पीठ पर कड़ा खोल होता है
SQUIRREL|Small, bushy tail, collects nuts|छोटी सी, झाड़ीदार पूंछ, पेड़ पर दाने जमा करती है
HAMSTER|A tiny pet that runs in a wheel|छोटा पालतू जीव जो पहिये में दौड़ता है
LEOPARD|A big cat with spots that climbs trees|धब्बों वाली बड़ी बिल्ली जो पेड़ पर चढ़ जाती है
BUFFALO|A heavy animal with curved horns that gives milk|मुड़े हुए सींगों वाला भारी जानवर, दूध भी देता है
CAMEL|The ship of the desert|इसे रेगिस्तान का जहाज़ कहते हैं
DONKEY|Carries loads, a cousin of the horse|बोझ ढोता है, घोड़े का रिश्तेदार
FALCON|A very fast hunting bird|बहुत तेज़ उड़ने वाला शिकारी पक्षी
PARROT|A green bird that can copy what you say|हरा पक्षी जो आपकी बोली की नकल करता है
LOBSTER|A sea creature with two big claws|दो बड़े पंजों वाला समुद्री जीव, लाल रंग का पकता है
JAGUAR|A spotted big cat from South America, also a car brand|दक्षिण अमेरिका की धब्बेदार बड़ी बिल्ली, इसी नाम की कार भी है
PANTHER|A big cat, often pictured all black|बड़ी जंगली बिल्ली, अक्सर पूरी काली दिखाई जाती है
RACCOON|Looks as if it wears a black eye mask|लगता है जैसे आंखों पर काला नकाब पहना हो
BEAVER|Builds dams with its strong teeth|मज़बूत दांतों से लकड़ी काटकर नदी पर बांध बनाता है
WALRUS|Lives on ice and has two long tusks|बर्फ़ में रहता है, दो लंबे दांत बाहर निकले होते हैं
OSTRICH|The biggest bird, runs but does not fly|सबसे बड़ा पक्षी, दौड़ता है पर उड़ता नहीं
FLAMINGO|A pink bird that stands on one leg|गुलाबी पक्षी जो एक पैर पर खड़ा रहता है
HEDGEHOG|Small and covered in spines, rolls into a ball|छोटा जीव, शरीर पर कांटे, गेंद जैसा सिकुड़ जाता है
MEERKAT|Stands up straight to look for danger|खतरा देखने के लिए सीधा खड़ा हो जाता है
ZEBRA|Looks like a horse with stripes|घोड़े जैसा, शरीर पर काली-सफ़ेद धारियां
BADGER|Digs burrows, black and white stripes on its face|ज़मीन में बिल खोदता है, चेहरे पर काली-सफ़ेद धारियां
BANANA|Yellow, and monkeys love it|पीला फल, बंदरों को बहुत पसंद
MANGO|The king of fruits|फलों का राजा
PINEAPPLE|Spiky skin and a crown of leaves|कांटेदार छिलका और सिर पर पत्तों का ताज
STRAWBERRY|Red, with its seeds on the outside|लाल फल, जिसके बीज बाहर दिखते हैं
BLUEBERRY|Small, round and blue|छोटा, गोल और नीले रंग का
CHERRY|Small and red, often sits on top of a cake|छोटा लाल फल, अक्सर केक के ऊपर लगता है
APRICOT|A small orange fruit, often eaten dried|नारंगी रंग का छोटा फल, सुखाकर भी खाते हैं
AVOCADO|Green and creamy, with one large stone|हरा, मक्खन जैसा गूदा, बीच में एक बड़ा बीज
COCONUT|Hard shell, with water inside|कड़ा खोल, अंदर मीठा पानी
GRAPEFRUIT|Large, bitter relative of the orange|संतरे का बड़ा और थोड़ा कड़वा रिश्तेदार
KIWI|Brown and hairy outside, green inside|बाहर से भूरा और रोएंदार, अंदर से हरा
LEMON|Yellow and very sour|पीला और बहुत खट्टा, शरबत बनता है
ORANGE|A juicy fruit that is also a colour|रसीला फल, इसी नाम का रंग भी है
PAPAYA|Orange inside, full of small black seeds|अंदर से नारंगी, ढेर सारे छोटे काले बीज
PEACH|Soft, fuzzy skin and one hard stone|मुलायम रोएंदार छिलका और एक कड़ी गुठली
PEAR|Green, narrow at the top and round at the bottom|हरा फल, ऊपर से पतला और नीचे से गोल
PLUM|Small and purple, with a stone|छोटा बैंगनी फल, अंदर गुठली
WATERMELON|Big and green, red and watery inside|बाहर से हरा, अंदर से लाल और पानी से भरा
RASPBERRY|A soft red berry made of tiny beads|छोटे-छोटे दानों से बना मुलायम लाल फल
POMEGRANATE|Full of red, juicy seeds|अंदर लाल रसीले दाने भरे होते हैं
GUAVA|Green outside, white or pink inside, eaten with salt|हरा फल, अंदर सफ़ेद या गुलाबी, नमक लगाकर खाते हैं
LYCHEE|Rough red skin, sweet white flesh, famous in Muzaffarpur|लाल खुरदुरा छिलका, अंदर सफ़ेद मीठा गूदा, मुज़फ़्फ़रपुर का मशहूर
MELON|A large, sweet summer fruit|गर्मियों का बड़ा और मीठा फल
APPLE|One a day keeps the doctor away|कहते हैं रोज़ एक खाओ, डॉक्टर से दूर रहो
GRAPE|Grows in bunches, wine is made from it|गुच्छों में लगता है, इससे वाइन बनती है
FIG|A soft fruit full of tiny seeds, often dried|छोटे-छोटे बीजों वाला फल, सुखाकर मेवे की तरह खाते हैं
DATE|A sweet brown fruit from a desert palm|रेगिस्तान के पेड़ का मीठा भूरा फल
TANGERINE|Like a small orange that is easy to peel|छोटे संतरे जैसा, आसानी से छिल जाता है
CANADA|A maple leaf on its flag|इसके झंडे पर लाल पत्ता बना है
BRAZIL|Famous for football and the Amazon|फ़ुटबॉल और अमेज़न जंगल के लिए मशहूर
MEXICO|South of the USA, home of tacos|अमेरिका के दक्षिण में, टैको यहीं का है
FRANCE|The Eiffel Tower stands here|आइफ़िल टावर यहीं है
GERMANY|Its capital is Berlin, home of BMW|राजधानी बर्लिन, BMW कार यहीं की है
ITALY|Shaped like a boot, home of pizza|नक्शे में जूते जैसा, पिज़्ज़ा यहीं से आया
SPAIN|Its capital is Madrid, known for bullfights|राजधानी मैड्रिड, सांडों की लड़ाई के लिए मशहूर
PORTUGAL|Vasco da Gama and Ronaldo come from here|वास्को डी गामा और रोनाल्डो यहीं के हैं
NORWAY|The midnight sun, capital Oslo|आधी रात का सूरज यहां दिखता है, राजधानी ओस्लो
SWEDEN|Gives the Nobel Prize, home of IKEA|नोबेल पुरस्कार यहां से मिलता है, IKEA भी यहीं का
FINLAND|Its capital is Helsinki, home of Nokia|राजधानी हेलसिंकी, नोकिया यहीं की कंपनी है
POLAND|Its capital is Warsaw|राजधानी वारसॉ
GREECE|The first Olympics were held here|पहले ओलंपिक खेल यहीं हुए थे
TURKEY|Its largest city is Istanbul, also a bird's name|सबसे बड़ा शहर इस्तांबुल, इसी नाम का एक पक्षी भी है
EGYPT|Land of the pyramids and the Nile|पिरामिड और नील नदी का देश
KENYA|An African safari country, capital Nairobi|अफ़्रीका का सफ़ारी वाला देश, राजधानी नैरोबी
NIGERIA|The African country with the most people|अफ़्रीका का सबसे ज़्यादा आबादी वाला देश
INDIA|The Taj Mahal is here|ताजमहल यहीं है
CHINA|Has a Great Wall that is thousands of kilometres long|हज़ारों किलोमीटर लंबी महान दीवार यहीं है
JAPAN|The land of the rising sun|उगते सूरज का देश
NEPAL|Mount Everest stands on its border|माउंट एवरेस्ट यहां है, भारत का पड़ोसी
VIETNAM|An Asian country, capital Hanoi|एशिया का देश, राजधानी हनोई
THAILAND|Its capital is Bangkok|राजधानी बैंकॉक, घूमने के लिए मशहूर
AUSTRALIA|A country that is also a continent, home of kangaroos|देश भी और महाद्वीप भी, कंगारू यहीं के हैं
CHILE|A long, very thin country in South America|दक्षिण अमेरिका का लंबा और बहुत पतला देश
PERU|Machu Picchu is here|माचू पिच्चू यहीं है
ARGENTINA|The football country of Messi|फ़ुटबॉलर मेसी का देश
ICELAND|Volcanoes and glaciers, capital Reykjavik|ज्वालामुखी और बर्फ़ का देश, राजधानी रेक्जाविक
IRELAND|A green island, capital Dublin|हरा-भरा टापू, राजधानी डबलिन
MOROCCO|North African country, home of Casablanca|उत्तरी अफ़्रीका का देश, कासाब्लांका शहर यहीं है
FOOTBALL|Eleven a side, only the keeper may use hands|11-11 खिलाड़ी, हाथ सिर्फ़ गोलकीपर लगा सकता है
CRICKET|Bat, ball and three stumps|बल्ला, गेंद और तीन विकेट
TENNIS|Rackets and a net, Wimbledon is its famous event|रैकेट और नेट, विंबलडन इसी का टूर्नामेंट है
BASEBALL|An American game with a bat, a glove and home runs|बल्ले और दस्ताने वाला अमेरिकी खेल, इसमें होम रन होता है
HOCKEY|Played with a curved stick, Dhyan Chand's game|मुड़ी हुई स्टिक का खेल, मेजर ध्यानचंद इसी के जादूगर थे
CYCLING|Sport on two wheels with pedals|दो पहियों पर पैडल मारने वाला खेल
ROWING|Moving a boat with oars|चप्पू से नाव चलाने का खेल
BOXING|Two people, gloves and a ring|दो खिलाड़ी, दस्ताने और रिंग, मुक्कों का खेल
KARATE|A Japanese fighting art with black belts|जापान की लड़ने की कला, इसमें ब्लैक बेल्ट मिलती है
ARCHERY|Bow and arrow|तीर और धनुष का खेल
FENCING|Sport with thin swords and masks|पतली तलवार और चेहरे पर जाली वाला खेल
GOLF|Hit a small ball into a hole far away|छोटी गेंद को दूर के छेद में डालना होता है
RUGBY|An oval ball that you carry and throw backwards|अंडे जैसी गेंद, हाथ में लेकर भागते हैं
SKIING|Sliding down snow on two long boards|दो लंबी पट्टियों पर बर्फ़ में फिसलना
SURFING|Riding sea waves on a board|बोर्ड पर खड़े होकर समंदर की लहरों पर चलना
SWIMMING|Done in a pool with arms and legs|पूल में हाथ-पैर चलाकर आगे बढ़ना
VOLLEYBALL|Six a side, hit the ball over a high net by hand|6-6 खिलाड़ी, हाथ से गेंद ऊंचे नेट के पार
BADMINTON|Rackets and a shuttlecock, P. V. Sindhu's game|रैकेट और चिड़िया, पी. वी. सिंधु का खेल
SNOOKER|Coloured balls, a cue and a green table|हरी मेज़, रंगीन गेंदें और लंबी छड़ी
BOWLING|Roll a heavy ball to knock down ten pins|भारी गेंद लुढ़काकर 10 पिन गिराने होते हैं
SAILING|Boat sport that uses the wind|हवा के सहारे नाव चलाने का खेल
CLIMBING|Going up a rock or a wall|चट्टान या दीवार पर ऊपर चढ़ना
JUDO|A Japanese sport where you throw your opponent|जापानी खेल, सामने वाले को पकड़कर पटकते हैं
DIVING|Jumping head first into water|ऊंचाई से सिर के बल पानी में कूदना
HANDBALL|Like football, but thrown by hand|फ़ुटबॉल जैसा, पर गेंद हाथ से फेंकते हैं
MARATHON|A running race of about 42 kilometres|करीब 42 किलोमीटर की दौड़
PLANET|Earth is one of these|पृथ्वी भी इनमें से एक है
GALAXY|Billions of stars together, ours is the Milky Way|अरबों तारों का समूह, हमारी वाली मिल्की वे है
COMET|A ball of ice with a glowing tail|बर्फ़ का गोला जिसकी चमकती पूंछ होती है
ASTEROID|A big rock that goes round the Sun|सूरज के चक्कर लगाने वाली बड़ी चट्टान
METEOR|A shooting star|टूटता हुआ तारा
NEBULA|A cloud of gas where stars are born|गैस का बादल जहां तारे जन्म लेते हैं
ORBIT|The path around a planet or star|किसी ग्रह या तारे के चारों ओर घूमने का रास्ता
ROCKET|It carries people and machines into space|इंसान और मशीन को अंतरिक्ष में ले जाता है
SATELLITE|Circles the Earth, helps with TV and GPS|पृथ्वी के चक्कर लगाता है, TV और GPS इसी से चलते हैं
TELESCOPE|Used to look at faraway stars|दूर के तारे देखने का यंत्र
ECLIPSE|The Moon hides the Sun|जब चांद सूरज को ढक लेता है
GRAVITY|The force that made Newton's apple fall|न्यूटन का सेब इसी ताकत से गिरा था
MERCURY|The planet closest to the Sun|सूरज के सबसे पास वाला ग्रह
VENUS|The hottest planet, called the morning star|सबसे गर्म ग्रह, इसे भोर का तारा भी कहते हैं
MARS|The red planet|लाल ग्रह
JUPITER|The largest planet|सबसे बड़ा ग्रह
SATURN|The planet with the famous rings|छल्लों वाला मशहूर ग्रह
URANUS|The seventh planet, it spins on its side|सूरज से सातवां ग्रह, लेटकर घूमता है
NEPTUNE|The planet farthest from the Sun|सूरज से सबसे दूर वाला ग्रह
ASTRONAUT|A person who travels to space|अंतरिक्ष में जाने वाला इंसान
COSMOS|Another word for the whole universe|पूरे ब्रह्मांड का दूसरा नाम
SUPERNOVA|The huge explosion of a dying star|मरते हुए तारे का ज़बरदस्त धमाका
QUASAR|An extremely bright centre of a faraway galaxy|दूर की आकाशगंगा का बहुत ही चमकीला केंद्र
LUNAR|Anything to do with the Moon|चांद से जुड़ी चीज़ों के लिए यह शब्द
SOLAR|Power made from sunlight has this name|सूरज से जुड़ा, धूप से बनी बिजली का नाम
STARDUST|Tiny bits left over from stars|तारों के बचे हुए बारीक कण
CORAL|Tiny sea animals build reefs out of it|छोटे समुद्री जीव इससे चट्टान जैसी रंगीन दीवार बनाते हैं
WHALE|The largest animal in the world|दुनिया का सबसे बड़ा जीव
SHARK|A feared fish with rows of sharp teeth|नुकीले दांतों वाली खतरनाक मछली
SEAHORSE|A small fish with a head like a pony|छोटी मछली जिसका मुंह घोड़े जैसा दिखता है
JELLYFISH|See-through, soft, and it stings|पारदर्शी और मुलायम, छूने पर डंक मारती है
STARFISH|A sea creature with five arms|पांच भुजाओं वाला समुद्री जीव, तारे जैसा दिखता है
OYSTER|Pearls are found inside it|मोती इसके अंदर मिलता है
SEAWEED|A plant of the sea, wrapped around sushi|समंदर का पौधा, सुशी इसी में लपेटते हैं
HARBOR|A safe place where ships stop|जहां जहाज़ आकर रुकते हैं
ISLAND|Land with water on every side|चारों तरफ़ पानी से घिरी ज़मीन
LAGOON|Calm, shallow water cut off from the sea|समंदर से अलग हुआ शांत और उथला पानी
CURRENT|The steady flow of water, also of electricity|पानी का लगातार बहाव, बिजली के लिए भी यही शब्द
TIDE|The sea rises and falls twice a day, thanks to the Moon|चांद की वजह से समंदर का चढ़ना और उतरना
WAVE|It rolls onto the beach again and again|बार-बार किनारे पर आकर टूटती है
ANCHOR|The heavy iron that keeps a ship in place|भारी लोहा जो जहाज़ को एक जगह रोके रखता है
SUBMARINE|A ship that travels under water|पानी के अंदर चलने वाला जहाज़
SAILOR|A person who works on a ship|जहाज़ पर काम करने वाला इंसान
LIGHTHOUSE|A tower that shows ships the way at night|मीनार जो रात में जहाज़ों को रास्ता दिखाती है
PEARL|A white gem found inside a shell|सीप से निकलने वाला सफ़ेद रत्न
SHELL|Children collect these on the beach|बच्चे इन्हें समंदर किनारे से चुनते हैं
CRAB|Walks sideways and pinches|टेढ़ा चलता है और पंजे से काटता है
PLANKTON|Tiny floating life that whales eat|पानी में तैरते बहुत छोटे जीव, व्हेल का खाना
REEF|A ridge under the sea, full of colourful fish|समंदर के नीचे की चट्टान, रंगीन मछलियों का घर
ABYSS|The deepest, darkest part of the sea|समंदर का सबसे गहरा और अंधेरा हिस्सा
PIZZA|Round, with cheese on top, cut into slices|गोल, ऊपर चीज़, टुकड़ों में काटकर खाते हैं
PASTA|Italian food such as macaroni and spaghetti|इटली का खाना, मैकरोनी इसी की एक किस्म है
BURGER|A patty between two round buns|दो गोल बन के बीच टिक्की
SANDWICH|A filling between two slices of bread|ब्रेड की दो स्लाइस के बीच भरावन
NOODLES|Long and thin, Maggi is one kind|लंबे और पतले, मैगी इसी की एक किस्म है
PANCAKE|Flat and round, served with syrup at breakfast|नाश्ते का मीठा गोल चीला, ऊपर शीरा डालते हैं
WAFFLE|A crisp cake with a pattern of squares|कुरकुरा, ऊपर चौकोर खाने बने होते हैं
OMELETTE|Made of beaten eggs in a pan|फेंटे हुए अंडे से तवे पर बनता है
SALAD|Raw, chopped vegetables|कच्ची कटी हुई सब्ज़ियां
CURRY|Spicy Indian gravy, eaten with rice|मसालेदार रस वाली सब्ज़ी, चावल के साथ खाते हैं
BISCUIT|Dipped in tea|चाय में डुबोकर खाते हैं
CHOCOLATE|Sweet and brown, made from cocoa|मीठी और भूरी, कोको से बनती है
CUPCAKE|A small cake for one person|एक इंसान के लिए छोटा सा केक
DUMPLING|Filled dough, steamed, a momo is one|आटे में भरावन, भाप में पका, मोमो जैसा
TACO|A folded Mexican shell with filling|मेक्सिको का खाना, मुड़ी हुई रोटी में भरावन
BURRITO|A rolled Mexican wrap with beans and rice|मेक्सिको का रोल, अंदर राजमा और चावल
SUSHI|Japanese rice rolls with fish|जापान का खाना, चावल और मछली के छोटे रोल
POPCORN|Eaten at the cinema|सिनेमा हॉल में खाते हैं, मकई से बनता है
PRETZEL|A salty snack twisted like a knot|गांठ की तरह मुड़ा हुआ नमकीन नाश्ता
MUFFIN|Looks like a cupcake without icing|कपकेक जैसा, पर ऊपर क्रीम नहीं होती
BROWNIE|A dark, square chocolate cake|गहरे रंग का चौकोर चॉकलेट केक
YOGURT|Milk that has set, used for lassi|जमा हुआ दूध, इससे लस्सी बनती है
CHEESE|Made from milk, mice are said to love it|दूध से बनता है, कहते हैं चूहों को पसंद है
BUTTER|Spread on toast and parathas|टोस्ट और पराठे पर लगाते हैं
HONEY|Bees make it|मधुमक्खियां इसे बनाती हैं
GUITAR|Six strings, played with the fingers|छह तारों वाला बाजा, उंगलियों से बजता है
PIANO|Black and white keys|काली-सफ़ेद पट्टियों वाला बड़ा बाजा
VIOLIN|Held under the chin and played with a bow|ठोड़ी के नीचे रखकर गज से बजाते हैं
TRUMPET|A loud brass horn|पीतल का तेज़ आवाज़ वाला बाजा, फूंककर बजता है
DRUMS|You hit them with sticks|डंडियों से पीटकर बजाते हैं
FLUTE|Lord Krishna plays one|भगवान कृष्ण इसे बजाते हैं
CELLO|Like a big violin, played sitting down|बड़े वायलिन जैसा, बैठकर बजाते हैं
HARMONICA|A small mouth organ that fits in a pocket|जेब में आने वाला छोटा बाजा, मुंह से बजता है
SAXOPHONE|A curved golden horn, loved in jazz|मुड़ा हुआ सुनहरा बाजा, जैज़ संगीत में बजता है
CLARINET|A long black wind instrument|लंबा काला बाजा, फूंककर बजाते हैं
MELODY|The tune that you hum|गाने की धुन, जो आप गुनगुनाते हैं
RHYTHM|The beat, and a word without a, e, i, o or u|ताल, इस शब्द में a, e, i, o, u कोई नहीं है
CHORUS|The part of a song that keeps coming back|गाने का वह हिस्सा जो बार-बार आता है
CONCERT|A live music show|संगीत का लाइव कार्यक्रम
ORCHESTRA|Many musicians led by a conductor|बहुत सारे वादक एक साथ, एक संचालक के इशारे पर
TEMPO|The speed of the music|संगीत की रफ़्तार
LYRICS|The words of a song|गाने के बोल
ALBUM|A collection of songs, or of photos|गानों का संग्रह, फ़ोटो वाला भी होता है
SINGER|Lata Mangeshkar was one|लता मंगेशकर यही थीं
BALLAD|A slow song that tells a story|धीमा गाना जो कोई कहानी सुनाता है
OPERA|A play in which everything is sung|ऐसा नाटक जिसमें सब कुछ गाकर बोलते हैं
HARP|A tall frame of strings, angels are drawn with it|तारों वाला ऊंचा बाजा, तस्वीरों में परियां इसे बजाती हैं
BANJO|A round body and strings, used in country music|गोल पेट और तार वाला बाजा, अमेरिकी लोक संगीत का
UKULELE|A tiny four-string guitar from Hawaii|हवाई का छोटा सा, चार तारों वाला गिटार
MOUNTAIN|Everest is the highest one|एवरेस्ट सबसे ऊंचा है
VALLEY|Low land between hills, Kashmir is one|पहाड़ों के बीच की नीची ज़मीन, कश्मीर भी यही है
FOREST|Full of trees and wild animals|पेड़ों और जंगली जानवरों से भरी जगह
RIVER|The Ganga is one|गंगा भी यही है
WATERFALL|Water dropping from a height|ऊंचाई से गिरता पानी
MEADOW|A field full of grass and flowers|घास और फूलों से भरा खुला मैदान
CANYON|A deep gap cut by a river, the Grand one is in the USA|नदी से कटी गहरी खाई, अमेरिका वाली सबसे मशहूर है
DESERT|Sand everywhere and hardly any rain|हर तरफ़ रेत, बारिश बहुत कम
GLACIER|A slow river of ice|बर्फ़ की धीरे चलने वाली नदी
VOLCANO|A mountain that spits out lava|पहाड़ जिससे लावा निकलता है
RAINBOW|Seven colours in the sky after rain|बारिश के बाद आसमान में सात रंग
THUNDER|The loud sound after lightning|बिजली चमकने के बाद की तेज़ गड़गड़ाहट
BREEZE|A light, pleasant wind|हल्की और सुहानी हवा
BLOSSOM|Flowers on a tree in spring|बसंत में पेड़ों पर आने वाले फूल
SUNFLOWER|Big and yellow, turns to the Sun|बड़ा पीला फूल जो सूरज की तरफ़ मुड़ता है
MAPLE|Its leaf is on Canada's flag|इस पेड़ का पत्ता कनाडा के झंडे पर है
WILLOW|Cricket bats are made from this tree|क्रिकेट के बल्ले इसी पेड़ की लकड़ी से बनते हैं
BAMBOO|Pandas eat it, ladders are made of it|पांडा इसे खाता है, सीढ़ी और टोकरी भी बनती है
CACTUS|A desert plant with spines|रेगिस्तान का कांटेदार पौधा
MOSS|Soft and green, grows on wet stones|गीले पत्थरों पर जमने वाली मुलायम हरी परत
FERN|A green plant with feathery leaves and no flowers|पंख जैसे पत्तों वाला पौधा, इसमें फूल नहीं आते
PEBBLE|A small, smooth stone|छोटा, चिकना पत्थर
CRYSTAL|A clear, shiny stone with flat sides|पारदर्शी चमकीला पत्थर, सपाट किनारों वाला
SUNSET|When the day ends and the sky turns orange|दिन ढलता है और आसमान नारंगी हो जाता है
DOCTOR|Treats sick people|बीमार लोगों का इलाज करता है
TEACHER|Works in a school|स्कूल में पढ़ाता है
ENGINEER|Designs bridges, machines or software|पुल, मशीन या सॉफ़्टवेयर बनाता है
PILOT|Flies a plane|हवाई जहाज़ उड़ाता है
CHEF|Runs a restaurant kitchen|रेस्टोरेंट की रसोई संभालता है
FARMER|Grows our food in the fields|खेत में अनाज उगाता है
NURSE|Looks after patients in a hospital|अस्पताल में मरीज़ों की देखभाल करती है
ARTIST|Paints and draws|चित्र बनाता है
DENTIST|Looks after your teeth|दांतों का इलाज करता है
LAWYER|Argues cases in court|अदालत में मुकदमा लड़ता है
PLUMBER|Repairs taps and water pipes|नल और पाइप ठीक करता है
BAKER|Makes bread and cakes|ब्रेड और केक बनाता है
BARBER|Cuts hair|बाल काटता है
DRIVER|Sits behind the steering wheel|स्टीयरिंग के पीछे बैठता है
WRITER|Premchand was one|प्रेमचंद यही थे
SCIENTIST|A. P. J. Abdul Kalam was one|ए. पी. जे. अब्दुल कलाम यही थे
ARCHITECT|Draws the plans for buildings|मकान और इमारतों का नक्शा बनाता है
FIREFIGHTER|Comes in a red truck to put out flames|लाल गाड़ी में आकर आग बुझाता है
POLICE|Catch thieves and wear a uniform|वर्दी पहनते हैं और चोर पकड़ते हैं
MECHANIC|Repairs cars and bikes|गाड़ी और बाइक ठीक करता है
CARPENTER|Makes furniture from wood|लकड़ी से फ़र्नीचर बनाता है
JOURNALIST|Reports the news|खबरें लाता और लिखता है
TAILOR|Stitches clothes|कपड़े सिलता है`.split("\n").forEach(function (l) { l = l.split("|"); window.CLUES[l[0]] = [l[1], l[2]]; });
