// Name one valid answer; the rarer it is, the deeper you sink.
// Each question: six lines of answers, from obvious to one of a kind. "a=b" means b is another way to say a.
  const TIERS = [["Splash", 10], ["Nice try", 15], ["Reef", 30], ["Deep water", 60], ["Trench", 85], ["One of a kind", 100]].map(([name, pts]) => ({ name, pts }));
  const RAW = `
Name a fruit
apple, banana, orange, mango, grape, strawberry, watermelon
dragon fruit=dragonfruit, kiwi=kiwifruit, pomegranate
pineapple, papaya, pear, peach, plum, cherry, lemon, guava, lychee=litchi, blueberry, raspberry, coconut
fig, apricot, grapefruit, lime, melon=muskmelon, blackberry, jackfruit, passion fruit, custard apple=sitaphal, date, avocado, cranberry, tangerine, nectarine, tomato, sapodilla=chikoo=chiku=sapota
persimmon, star fruit=carambola, durian, rambutan, quince, mulberry, gooseberry=amla, kumquat, tamarind, mangosteen, bael=wood apple, jamun=java plum, olive, pomelo, clementine, satsuma, blackcurrant, plantain
soursop, longan, ugli fruit, medlar, salak=snake fruit, jabuticaba, feijoa, cherimoya, breadfruit, loquat, langsat, yuzu, ackee, miracle fruit, phalsa, buddha's hand, sea buckthorn, cloudberry
Name a country in Africa
south africa, egypt, nigeria, kenya
madagascar, morocco, ethiopia
ghana, tanzania, uganda, zimbabwe, algeria, libya, tunisia, sudan, somalia, congo=republic of the congo=democratic republic of the congo=drc, rwanda, senegal
cameroon, angola, mozambique, zambia, namibia, botswana, mali, ivory coast=cote d'ivoire, mauritius, niger, chad, seychelles
liberia, sierra leone, malawi, gabon, togo, benin, guinea, eritrea, burkina faso, gambia=the gambia, mauritania, south sudan, burundi, lesotho, eswatini=swaziland, central african republic
djibouti, comoros, cape verde=cabo verde, equatorial guinea, guinea-bissau=guinea bissau, sao tome and principe=sao tome
Name a musical instrument
guitar, piano, drums=drum, violin, flute
ukulele, harmonica=mouth organ, saxophone
trumpet, tabla, sitar, cello, keyboard, harp, clarinet, bass guitar=bass, accordion, trombone
banjo, xylophone, tambourine, triangle, harmonium, organ, recorder, viola, tuba, oboe, double bass, bagpipes=bagpipe, mandolin, maracas, cymbals=cymbal, dhol, synthesizer
bassoon, french horn, piccolo, lute, bongos=bongo, gong, sarod, veena, santoor, castanets, djembe, steelpan=steel drum, kazoo, didgeridoo, marimba, mridangam, shehnai, glockenspiel, lyre, sarangi, bansuri, dholak, cowbell, zither
theremin, hurdy-gurdy=hurdy gurdy, cor anglais=english horn, ektara, ocarina, kalimba=mbira, ghatam, erhu, koto, shamisen, balalaika, celesta, euphonium, dulcimer, vuvuzela, melodica, harpsichord, glass harmonica, pipa, nadaswaram, shakuhachi
Name a dog breed
labrador=labrador retriever=lab, german shepherd, golden retriever, pug, bulldog, poodle
husky=siberian husky, chihuahua, rottweiler
beagle, dalmatian, pomeranian, dachshund=sausage dog, boxer, doberman=dobermann, shih tzu, corgi, great dane, pitbull=pit bull
border collie, collie, greyhound, yorkshire terrier=yorkie, french bulldog, cocker spaniel, saint bernard=st bernard, chow chow, maltese, shiba inu, akita, jack russell=jack russell terrier, bull terrier, mastiff
basset hound, samoyed, newfoundland, whippet, bichon frise, australian shepherd, bloodhound, weimaraner, boston terrier, springer spaniel, schnauzer, irish setter, cane corso, papillon, pekingese, irish wolfhound, rajapalayam, mudhol hound, afghan hound
basenji, komondor, saluki, lhasa apso, shar pei=shar-pei, borzoi, xoloitzcuintli=xolo, affenpinscher, chippiparai, puli, schipperke, otterhound, lagotto romagnolo, norwegian lundehund, kuvasz, bergamasco, kombai, keeshond, azawakh, lowchen
Name something found in a kitchen
knife, spoon, fork, plate, fridge=refrigerator, stove, oven, pan=frying pan
microwave, sink, kettle
bowl, glass, cup, toaster, pot, mug, blender=mixer, table, pressure cooker, spices, salt, tap=faucet
chopping board=cutting board, dishwasher, spatula, ladle, whisk, grater, peeler, tray, jar, rolling pin, colander=strainer=sieve, oil, bin=dustbin=trash can, air fryer, freezer, apron
tongs, can opener=tin opener, measuring cup, corkscrew, tea towel=dish towel, oven mitt=oven glove, mortar and pestle=pestle=mortar, sponge, foil, chimney=extractor fan, rice cooker, garlic press, funnel, timer, lighter, chakla, tawa, thermos, butter dish, cling film
salad spinner, melon baller, mandoline, zester, egg timer, pastry brush, sugar tongs, trivet, idli maker=idli stand, bain-marie=bain marie, piping bag, meat thermometer, nutcracker, sil batta, gravy boat, pizza cutter, cookie cutter, egg slicer, toothpick
Name a Shah Rukh Khan film
dilwale dulhania le jayenge=ddlj, kuch kuch hota hai, kabhi khushi kabhie gham=k3g=kabhi khushi kabhi gham, pathaan, jawan
chennai express, om shanti om, my name is khan
devdas, chak de india=chak de, kal ho naa ho=kal ho na ho, don, main hoon na, veer zaara=veer-zaara, baazigar, darr, dil to pagal hai, rab ne bana di jodi, dunki
swades, raees, dear zindagi, happy new year, dil se=dil se.., karan arjun, ra one=ra.one, don 2, mohabbatein, jab tak hai jaan, kabhi alvida naa kehna=kank, zero, fan, dilwale
pardes, josh, baadshah, deewana, kabhi haan kabhi naa, yes boss, koyla, paheli, jab harry met sejal, asoka=ashoka, chalte chalte, anjaam, billu
phir bhi dil hai hindustani, duplicate, maya memsaab, raju ban gaya gentleman, chamatkar, one 2 ka 4, trimurti, ram jaane, chaahat, english babu desi mem, guddu, oh darling yeh hai india, zamaana deewana, idiot, in which annie gives it those ones, hum tumhare hain sanam, dil aashna hai, king uncle
Name a sport played with a ball
football=soccer, cricket, basketball, tennis
golf, rugby, baseball
volleyball, table tennis=ping pong, hockey=field hockey, bowling=ten pin bowling, american football, handball, snooker, pool
squash, billiards, softball, water polo, netball, polo, dodgeball, beach volleyball, kickball, throwball, pickleball, futsal
lacrosse, croquet, padel, racquetball, australian rules football=afl, bocce, hurling, gaelic football, lawn bowls=bowls, sepak takraw, beach soccer, paintball, street hockey, lagori=pithu=seven stones
petanque, korfball, jai alai, fives, shinty, bandy, goalball, boccia, pelota, tchoukball, real tennis, rounders, kin-ball, canoe polo, roller hockey, footgolf, teqball, gateball, camogie, bossaball
Name a planet, moon or dwarf planet in our solar system
earth, mars, jupiter, saturn, moon=the moon, venus
pluto, uranus, neptune
mercury
europa, titan, io, ganymede
callisto, phobos, deimos, enceladus, triton, ceres, charon, eris
miranda, oberon, titania, ariel, umbriel, mimas, haumea, makemake, iapetus, rhea, dione, tethys, hyperion, nereid, proteus, amalthea, phoebe, sedna, puck, janus
Name a bird
crow, pigeon, parrot, eagle, sparrow, peacock, owl
penguin, flamingo, ostrich
duck, swan, hen=chicken=rooster, turkey, hawk, vulture, kingfisher, woodpecker, robin, seagull=gull, goose, falcon, hummingbird, dove
toucan, pelican, crane, stork, emu, raven, magpie, kiwi, myna=mynah, cuckoo=koel, heron, kite, puffin, albatross, canary, macaw, blackbird, blue jay, swallow, quail
ibis, cockatoo, bulbul, pheasant, hornbill, egret, cassowary, nightingale, finch, lark, osprey, condor, starling, partridge, budgie=budgerigar, kestrel, wren, kookaburra, roadrunner, cormorant, drongo, hoopoe, lapwing, cardinal
shoebill, bee-eater=bee eater, secretary bird, lyrebird, bowerbird, hoatzin, potoo, great indian bustard=bustard, nuthatch, avocet, kakapo, bittern, corncrake, jacana, frogmouth, oystercatcher, spoonbill, guillemot, turnstone, booby=blue-footed booby, dunnock, wallcreeper, quetzal
Name a capital city in Europe
london, paris, rome, berlin, madrid
amsterdam, vienna, moscow
lisbon, athens, dublin, stockholm, oslo, copenhagen, prague, budapest, brussels, warsaw, helsinki, kyiv=kiev
bern=berne, bucharest, belgrade, zagreb, sofia, reykjavik, edinburgh, monaco
bratislava, ljubljana, tallinn, riga, vilnius, sarajevo, minsk, tirana, luxembourg=luxembourg city, skopje, cardiff, belfast, vatican city
valletta, podgorica, chisinau, andorra la vella, vaduz, san marino, pristina, nicosia
Name an Indian dish
biryani, butter chicken, dosa, samosa, idli, dal=daal=dal makhani
paneer tikka, pav bhaji, chole bhature
naan, pani puri=golgappa=puchka, vada pav, palak paneer, paneer butter masala, rajma=rajma chawal, pulao, paratha, poha, tandoori chicken, kheer, gulab jamun, jalebi
dhokla, upma, khichdi, sambar=sambhar, rogan josh, vada=medu vada, uttapam, aloo gobi, chicken tikka masala, korma, raita, pakora=bhajiya, misal pav, malai kofta, kadhi, rasgulla, momos, bhel puri, aloo paratha, chaat, vindaloo, halwa
litti chokha, undhiyu, dal baati churma=dal bati=daal baati churma, haleem, nihari, appam, puttu, pongal, bisi bele bath, rasam, thepla, khandvi, macher jhol=fish curry, baingan bharta, sarson ka saag, laal maas, modak, avial, sabudana khichdi, puran poli, kebab=galouti kebab, mysore pak, thukpa
gatte ki sabzi, pathrode, khar, dhansak, eromba, chingri malai curry, sel roti, zunka bhakar=pitla bhakri, bamboo shoot curry, kosha mangsho, patra ni machhi, pesarattu, gushtaba, chhena poda, sattu paratha, kothu parotta, kozhukattai, sandesh, khaja, jadoh, dal dhokli, bedmi puri, kori rotti, yakhni, phirni, ker sangri, smoked pork
Name a superhero
batman, superman, spider-man=spiderman=spider man, iron man=ironman
deadpool, black panther, ant-man=antman
captain america, thor, hulk, wonder woman, flash=the flash, wolverine, aquaman, shaktimaan, krrish, captain marvel
black widow, doctor strange=dr strange, green lantern, hawkeye, robin, supergirl, batgirl, daredevil, green arrow, vision, scarlet witch, cyclops, storm, professor x, star-lord=starlord, falcon, groot
cyborg, punisher, silver surfer, ghost rider, blade, shazam, luke cage, jessica jones, jean grey, nightcrawler, mr incredible, human torch, hellboy, moon knight, she-hulk, ms marvel, nightwing, rogue, beast, shang-chi, wasp, invisible woman, blue beetle, static shock, elastigirl, minnal murali, flying jatt, nagraj, gamora, martian manhunter
booster gold, squirrel girl, zatanna, plastic man, moon girl, metamorpho, doctor fate, big bertha, kitty pryde, swamp thing, darkhawk, super commando dhruva, doga, jubilee, captain britain, the tick, black canary, namor, dazzler, gambit, darkwing duck, cloak and dagger, animal man, huntress, hawkgirl, bhokal
Name a chemical element
oxygen, hydrogen, gold, iron, carbon, silver
helium, uranium, mercury
nitrogen, sodium, calcium, copper, aluminium=aluminum, chlorine, zinc, potassium, lead, magnesium, neon
lithium, sulphur=sulfur, phosphorus, platinum, tin, nickel, iodine, fluorine, silicon, titanium, argon, plutonium, cobalt
barium, boron, chromium, manganese, arsenic, xenon, krypton, radium, radon, bromine, tungsten, cadmium, bismuth, beryllium, palladium, polonium, antimony, caesium=cesium, vanadium, thorium, einsteinium, selenium, strontium
yttrium, ytterbium, praseodymium, seaborgium, tantalum, rhenium, osmium, hafnium, erbium, terbium, holmium, dysprosium, promethium, technetium, rubidium, gallium, germanium, tellurium, indium, niobium, oganesson, tennessine, astatine, francium, lutetium, ruthenium, rhodium, scandium, iridium, darmstadtium, bohrium, zirconium, molybdenum, neodymium, gadolinium, samarium, europium, cerium, lanthanum, thulium, americium, curium, moscovium, nihonium
Name something you'd take to the beach
towel, sunscreen=sun cream, sunglasses, umbrella
bucket and spade=bucket, book, snacks
swimsuit=bikini=swimming costume, hat=cap, water=water bottle, ball=beach ball=football, flip flops=slippers=sandals, chair=beach chair, camera, phone, speaker, food
surfboard, blanket=beach mat=mat, cooler=ice box, frisbee, snorkel, goggles, drinks=beer, kite, shorts, cards=playing cards, headphones=earphones, ice cream
lilo=airbed, volleyball net, picnic basket, tent, boogie board=bodyboard, arm bands=armbands, bat and ball=cricket bat, wet wipes, rubber ring, power bank, guitar, spare clothes, first aid kit, magazine, wetsuit, comb, lip balm, dry bag
metal detector, aloe vera, baby powder=talcum powder, windbreak, fishing rod, paddleboard, rock pool net, binoculars, hammock, tide times=tide table, shell bag, ukulele, sand anchor, after sun, flippers, nose clip, clothes pegs
Name a programming language
python, java, javascript=js, c++=cpp
html, sql, css
c, c#=c sharp, php, typescript, ruby, swift, go=golang, r, kotlin, rust
perl, scratch, matlab, basic=visual basic, bash, assembly, scala, pascal, cobol, fortran, dart, lua, haskell, objective-c=objective c
lisp, erlang, elixir, julia, prolog, groovy, clojure, f#, solidity, ada, delphi, logo, apex, powershell, zig, scheme, smalltalk, awk, actionscript, ocaml, glsl, gdscript
brainfuck, apl, forth, simula, algol, nim, crystal, racket, haxe, elm, tcl, malbolge, lolcode, postscript, eiffel, coffeescript, vala, rexx, chapel, purescript, idris, j, befunge, odin, piet
Name a type of cheese
cheddar, mozzarella, parmesan, cottage cheese, paneer
brie, feta, blue cheese
gouda, swiss, cream cheese, camembert, ricotta, stilton, american cheese=american, goat's cheese=goat cheese
edam, halloumi, emmental=emmenthal, gorgonzola, red leicester, mascarpone, provolone, monterey jack, gruyere, pecorino, roquefort, burrata, string cheese, pepper jack
manchego, wensleydale, colby, havarti, raclette, asiago, lancashire, grana padano, cheshire, babybel, double gloucester, quark, queso fresco, processed cheese, philadelphia, taleggio, amul, bocconcini, jarlsberg, caerphilly
stinking bishop, limburger, munster, chhurpi, kalari, bandel, casu marzu, reblochon, comte, fontina, port salut, neufchatel, epoisses, brunost, vacherin, kefalotyri, cornish yarg, kashkaval, tomme de savoie, oaxaca, pule, morbier, idiazabal, akkawi
Name a board game
chess, monopoly, scrabble, ludo, snakes and ladders
cluedo=clue, risk, catan=settlers of catan
carrom, checkers=draughts, battleship, business, pictionary, the game of life=game of life, jenga, guess who, operation, trivial pursuit, connect four=connect 4
ticket to ride, backgammon, chinese checkers, mouse trap, go, othello=reversi, sorry, candy land=candyland, codenames, pandemic, scotland yard, stratego, hungry hungry hippos=hungry hippos, mastermind, taboo, yahtzee, scattergories
carcassonne, azul, wingspan, dixit, splendor, cranium, blokus, frustration, axis and allies, articulate, balderdash, mancala, gloomhaven, 7 wonders=seven wonders, betrayal at house on the hill, terraforming mars, downfall, pachisi, game of thrones, buckaroo, sequence, rummikub
twilight imperium, hive, brass birmingham=brass, scythe, diplomacy, dominion, agricola, power grid, quoridor, abalone, puerto rico, shogi, nine men's morris, tigris and euphrates, hex, acquire, senet, patchwork, everdell, spirit island, root, arkham horror, xiangqi, santorini, photosynthesis, tsuro, cascadia, ark nova
Name a part of the human body
arm, leg, hand, head, foot, eye, nose, heart
elbow, ear, brain
knee, finger, mouth, toe, neck, shoulder, stomach, lung, liver, kidney, chest, back, tongue, hair, ankle
wrist, thumb, chin, cheek, forehead, hip, teeth=tooth, lip, skin, thigh, nail=fingernail, eyebrow, eyelash, heel, belly button=navel, throat, skull, rib, spine, calf, shin, intestine
appendix, pancreas, bladder, eyelid, palm, armpit, collarbone=clavicle, gall bladder=gallbladder, knuckle, nostril, femur, spleen, tonsils, thyroid, temple, jaw, buttock=bum, artery, vein, diaphragm, pupil, iris, retina, kneecap=patella, earlobe, achilles tendon, cornea, larynx=voice box, groin, tibia, scapula
philtrum, uvula, stapes, coccyx=tailbone, epiglottis, cerebellum, cochlea, duodenum, medulla oblongata, septum, pinky toe, hamstring, sternum, humerus, ulna, metatarsal, islets of langerhans, pituitary gland, hypothalamus, aorta, vena cava, sartorius, hallux, glabella, lunula, adrenal gland, thymus, perineum, vocal cords, tragus, hippocampus, malleus, anvil=incus, popliteal fossa
Name an Indian state or union territory
maharashtra, delhi, kerala, goa, punjab, rajasthan, gujarat
tamil nadu, uttar pradesh=up, jammu and kashmir=kashmir=j&k
karnataka, west bengal=bengal, bihar, madhya pradesh=mp, haryana, telangana, andhra pradesh, himachal pradesh, assam
odisha=orissa, uttarakhand, jharkhand, sikkim, chhattisgarh, chandigarh
manipur, meghalaya, nagaland, ladakh, tripura, arunachal pradesh, mizoram, puducherry=pondicherry, andaman and nicobar=andaman and nicobar islands=andaman
lakshadweep, dadra and nagar haveli and daman and diu=daman and diu=dadra and nagar haveli=daman
Name a vegetable
carrot, potato, onion, cabbage, cauliflower, broccoli, tomato
aubergine=brinjal=eggplant, spinach=palak, sweet potato
cucumber, peas=pea, lettuce, garlic, pumpkin, okra=ladyfinger=lady finger=bhindi, radish, beetroot, corn=sweetcorn, pepper=capsicum=bell pepper
celery, zucchini=courgette, beans=green beans, turnip, ginger, kale, leek, asparagus, bitter gourd=karela, bottle gourd=lauki, mushroom, chilli=chili, parsnip, brussels sprouts=brussels sprout, butternut squash=squash
artichoke, yam, fennel, shallot, pak choi=bok choy, ridge gourd=turai, drumstick=moringa, swede=rutabaga, rocket=arugula, chard=swiss chard, colocasia=arbi=taro, spring onion=scallion, fenugreek=methi, watercress, pointed gourd=parwal, ivy gourd=tindora, chicory, cassava, apple gourd=tinda, endive
kohlrabi=knol khol, celeriac, romanesco, salsify, jicama, daikon, samphire, jerusalem artichoke, lotus root, chayote=chow chow, snake gourd, water chestnut, elephant foot yam=suran, radicchio, fiddlehead, mizuna, cardoon, sorrel, collard greens, banana flower, mustard greens, tatsoi, oca, purslane, sunchoke, ramps
Name a dance style
ballet, hip hop=hip-hop, salsa, bharatanatyam=bharatnatyam, tango
breakdance=breaking=breakdancing, kathak, bhangra
tap=tap dance, jazz, waltz, contemporary, belly dance=belly dancing, ballroom, garba, samba, bollywood, line dance=line dancing
flamenco, kathakali, odissi, kuchipudi, swing, cha cha=cha-cha-cha, foxtrot, rumba, zumba, pole dance=pole dancing, k-pop=kpop, jive, street, locking, popping, disco
quickstep, paso doble, lindy hop, polka, manipuri, ghoomar, mohiniyattam, bihu, lavani, krump=krumping, morris dance=morris dancing, charleston, irish dance=riverdance, bachata, limbo, dandiya, twerking=twerk, capoeira, can-can=can can, merengue, voguing, chhau, haka, modern
viennese waltz, sattriya, giddha, kizomba, hula, mambo, yakshagana, zouk, gavotte, shuffle=melbourne shuffle, clogging, tarantella, dabke, jitterbug, minuet, shim sham, turf, kalbelia, tamasha, lambada, butoh, mazurka, forro, rouf, highland fling, gumboot, stepping, square dance
Name a mode of transport
car, bus, train, bike=bicycle=cycle, plane=aeroplane=airplane, boat
auto rickshaw=rickshaw=auto=tuk tuk, metro=subway=underground, scooter
ship, taxi=cab, motorbike=motorcycle, truck=lorry, helicopter, tram, van, walking, ferry
horse, skateboard, submarine, hot air balloon=balloon, rocket, cable car=ropeway, jet, camel, bullock cart=bull cart, yacht, electric scooter=e-scooter, canoe, limousine=limo, rollerblades=roller skates, tractor, jeep
hovercraft, segway, elephant, donkey, monorail, sled=sleigh, kayak, raft, horse and carriage=carriage, parachute, paraglider, glider, funicular, gondola, unicycle, moped, speedboat, jet ski, snowmobile, caravan=motorhome, escalator, hyperloop, toy train, ambulance, quad bike, dog sled, wheelchair, shikara
zeppelin=airship=blimp, palanquin=palki, penny farthing, coracle, hydrofoil, catamaran, trolleybus, tandem, pogo stick, zorb, jetpack, tonga, velomobile, sedan chair, maglev, dinghy, zip line, hang glider, autogyro, recumbent bike, sinclair c5, stilts, vaporetto, golf buggy=golf cart, dhow, paternoster, snowcat
Name a Disney or Pixar film
frozen, the lion king=lion king, toy story, finding nemo, aladdin, cinderella
moana, up, inside out
beauty and the beast, the little mermaid=little mermaid, cars, tangled, coco, monsters inc=monsters, ratatouille, snow white=snow white and the seven dwarfs, mulan, the jungle book=jungle book, the incredibles=incredibles, bambi, dumbo, encanto, zootopia
wall-e=walle=wall e, brave, pocahontas, tarzan, hercules, peter pan, pinocchio, lilo and stitch=lilo & stitch, sleeping beauty, big hero 6, a bug's life=bugs life, finding dory, 101 dalmatians=one hundred and one dalmatians, soul, luca, turning red, mary poppins, wreck-it ralph=wreck it ralph, pirates of the caribbean, elemental
the princess and the frog=princess and the frog, bolt, fantasia, lady and the tramp, the aristocats=aristocats, robin hood, the sword in the stone=sword in the stone, onward, raya and the last dragon=raya, high school musical, chicken little, the emperor's new groove=emperor's new groove, alice in wonderland, brother bear, winnie the pooh, strange world, the good dinosaur=good dinosaur, maleficent, enchanted, wish, cruella
atlantis=atlantis the lost empire, treasure planet, the black cauldron=black cauldron, the fox and the hound=fox and the hound, oliver and company, home on the range, the rescuers=rescuers, basil the great mouse detective=great mouse detective, meet the robinsons, saludos amigos, the three caballeros=three caballeros, song of the south, dinosaur, bedknobs and broomsticks, pete's dragon, tron, the love bug=herbie, flubber, hocus pocus, the rescuers down under, swiss family robinson, make mine music
Name a job where you wear a uniform
police officer=police=policeman, doctor, nurse, pilot, soldier=army, firefighter=fireman
chef=cook, waiter=waitress, postman=mailman
security guard=guard, flight attendant=air hostess=cabin crew, sailor=navy, traffic police, judge, lawyer, footballer, ambulance driver=paramedic, bus conductor
surgeon, cleaner, delivery driver=delivery boy, mechanic, prison guard=prison officer, butler, hotel porter=bellboy, train driver, ship captain=captain, astronaut, lifeguard, barista, priest, coast guard, referee, construction worker, maid, ticket collector=tte=tc, scientist
dentist, vet, umpire, jockey, park ranger=ranger, scout leader, nun, butcher, zookeeper, pharmacist, crossing guard=lollipop lady, petrol pump attendant, museum guard, customs officer, chauffeur, beekeeper, cricketer, supermarket worker=cashier, lab technician, monk, doorman, bouncer, bank guard
beefeater=yeoman warder, swiss guard, bullfighter=matador, sommelier, dabbawala, fencer, chimney sweep, bomb disposal expert, pit crew, harbour pilot, ball boy=ball girl, geisha, croupier, drum major, queen's guard=king's guard, lighthouse keeper, hazmat worker, gondolier, falconer, night watchman=chowkidar, town crier, station master
Name a colour that isn't in the rainbow
pink, black, white, brown, grey=gray
gold, silver, purple
beige, turquoise, maroon, magenta, cream, peach, teal, navy=navy blue, cyan
lavender, olive, khaki, mustard, burgundy, lilac, bronze, tan, coral, mauve, ivory, rust, crimson, aqua, charcoal
ochre=ocher, sepia, taupe, fuchsia, salmon, copper, mahogany, off-white=off white, plum, sienna=burnt sienna, scarlet, mint, champagne, ecru, rose, umber, sand, amber, emerald, aquamarine, chocolate, slate, periwinkle
puce, vermilion, chartreuse, cerulean, fulvous, gamboge, fawn, cerise, heliotrope, wenge, celadon, bistre, eau de nil, carmine, russet, feldgrau, aubergine, cinnabar, verdigris, smaragdine, alizarin, isabelline, buff, oxblood, titian, malachite, amaranth
Name an animal that lives in the sea
shark, whale, dolphin, octopus, fish, crab
jellyfish, turtle=sea turtle, starfish
seal, squid, lobster, seahorse, stingray=ray, blue whale, orca=killer whale, tuna, eel, prawn=shrimp, walrus, sea lion, clownfish
swordfish, manta ray, oyster, salmon, coral, narwhal, hammerhead shark=hammerhead, pufferfish, manatee, urchin=sea urchin, clam, angelfish, cod, barracuda, anglerfish, krill, mackerel, mussel, snail
cuttlefish, sea cucumber, dugong, nautilus, sea anemone=anemone, sponge, plankton, marlin, sunfish, lionfish, porpoise, beluga=beluga whale, moray eel, stonefish, barnacle, scallop, hermit crab, sea snake, sea otter, giant squid, whale shark, haddock, flying fish, parrotfish, humpback whale, sardine, anchovy, pomfret
mantis shrimp, coelacanth, blobfish, sea slug=nudibranch, vampire squid, dumbo octopus, goblin shark, leafy sea dragon=sea dragon, oarfish, horseshoe crab, tardigrade, portuguese man o' war=man o war, gulper eel, yeti crab, isopod=giant isopod, sea pig, remora, wobbegong, viperfish, cone snail, lamprey, sea spider, chiton, hagfish, pistol shrimp, cookiecutter shark, sea squirt, lumpsucker, christmas tree worm, geoduck, limpet
Name a cricketer who has played for India
sachin tendulkar=sachin=tendulkar, virat kohli=kohli=virat, ms dhoni=dhoni, rohit sharma=rohit
yuvraj singh=yuvraj, kapil dev, jasprit bumrah=bumrah
rahul dravid=dravid, sourav ganguly=ganguly, virender sehwag=sehwag, hardik pandya=hardik, ravindra jadeja=jadeja, kl rahul, rishabh pant=pant, shikhar dhawan=dhawan, zaheer khan, harbhajan singh=harbhajan, suresh raina=raina, shubman gill=gill, suryakumar yadav=surya, smriti mandhana=mandhana, sunil gavaskar=gavaskar
anil kumble=kumble, gautam gambhir=gambhir, mohammed shami=shami, ravichandran ashwin=ashwin, bhuvneshwar kumar, vvs laxman=laxman, ajinkya rahane=rahane, cheteshwar pujara=pujara, irfan pathan, mohammed siraj=siraj, shreyas iyer, mithali raj, harmanpreet kaur, jhulan goswami, ravi shastri, mohammad azharuddin=azharuddin, ishant sharma, yuzvendra chahal=chahal, kuldeep yadav, yashasvi jaiswal=jaiswal, sreesanth, yusuf pathan, ashish nehra=nehra, dinesh karthik
javagal srinath=srinath, ajay jadeja, umesh yadav, venkatesh prasad, axar patel, sanju samson, ishan kishan, shafali verma, parthiv patel, mohammad kaif=kaif, robin uthappa, munaf patel, rp singh, bishan singh bedi=bedi, mohinder amarnath, dilip vengsarkar=vengsarkar, kris srikkanth, syed kirmani, arshdeep singh, ambati rayudu, deepti sharma, jemimah rodrigues, navjot singh sidhu=sidhu, vinod kambli, washington sundar, shardul thakur, manoj tiwary, ajit agarkar
stuart binny, joginder sharma, gundappa viswanath, lala amarnath, ck nayudu, vijay hazare, erapalli prasanna, piyush chawla, praveen kumar, roger binny, farokh engineer, nayan mongia, sanjay bangar, hemang badani, laxmi ratan shukla, varun aaron, vijay merchant, madan lal, chetan sharma, narendra hirwani, debasis mohanty, amit mishra, vinoo mankad, diana edulji, sadagoppan ramesh, abhinav mukund, karun nair, saba karim, naman ojha, robin singh, balwinder sandhu, wasim jaffer, syed abid ali, poonam yadav, deep dasgupta
Name something that flies
plane=aeroplane=airplane, bird, helicopter, kite, butterfly, bee
superman, drone, bat
mosquito, fly=housefly, rocket, eagle, dragonfly, balloon=hot air balloon, parrot, pigeon, moth, jet, wasp, crow
time, ladybird=ladybug, glider, owl, paper plane=paper aeroplane, frisbee, fairy, dragon, witch, angel, spaceship, flag, seagull, hummingbird, parachute, arrow, peter pan, santa=santa claus
flying fish, flying squirrel, zeppelin=airship=blimp, missile, satellite, boomerang, cockroach, hang glider, pegasus, pterodactyl=pterosaur, hoverboard, magic carpet=carpet, beetle, grasshopper, locust, tinker bell, bullet, hanuman, iron man, hornet, jetpack, dandelion seed, firefly, ufo, shuttlecock, buckbeak, phoenix, autogyro
saucer, maple seed=sycamore seed, colugo, ornithopter, microlight, mayfly, pushpak vimana=vimana, archaeopteryx, cockchafer, confetti, pollen, lacewing, discus, crane fly=daddy longlegs, thestral, griffin, pigs=pig, winged monkey, kite surfer, chinook, sputnik, rumours=rumour, hippogriff, quidditch player, golden snitch=snitch, spore, appa, ashes, caddisfly, sparks
Name a spice or herb
turmeric=haldi, pepper=black pepper, salt, chilli=chili=red chilli, cumin=jeera, cinnamon
saffron=kesar, coriander=cilantro=dhania, garlic
cardamom=elaichi, clove=laung, basil, mint=pudina, ginger, mustard=mustard seeds, oregano, parsley, paprika
rosemary, thyme, nutmeg=jaiphal, bay leaf=tej patta, star anise, fennel=saunf, curry leaves=curry leaf, garam masala, fenugreek=methi=kasuri methi, vanilla, dill, sage, tulsi=holy basil, chives, lemongrass
carom seeds=ajwain=carom, asafoetida=hing, mace=javitri, tarragon, sumac, allspice, nigella seeds=kalonji=nigella, marjoram, poppy seeds=khus khus, cayenne=cayenne pepper, white pepper, dry mango powder=amchur=mango powder, black cardamom, aniseed=anise, black salt=kala namak, caraway, tamarind, sesame, lavender, liquorice, horseradish
grains of paradise, kokum, stone flower=dagad phool, sichuan pepper=szechuan pepper, lovage, chervil, borage, annatto, mahlab, juniper=juniper berries, galangal, long pepper=pippali, fenugreek leaves, hyssop, savory, wasabi, shiso=perilla, za'atar=zaatar, epazote, timur, teppal=tirphal, cubeb, asafetida, nagkesar, pandan, ratan jot, angelica, cassia
Name a country in Asia
india, china, japan, pakistan, nepal
sri lanka, thailand, bangladesh
south korea=korea, singapore, malaysia, indonesia, vietnam, afghanistan, philippines=the philippines, iran, iraq, saudi arabia, uae=united arab emirates, north korea
bhutan, myanmar=burma, maldives, cambodia, qatar, israel, mongolia, turkey=turkiye, taiwan, syria, russia, kuwait, oman
laos, uzbekistan, kazakhstan, jordan, lebanon, yemen, bahrain, palestine, tajikistan, turkmenistan
brunei, kyrgyzstan, azerbaijan, armenia, georgia, timor-leste=east timor=timor leste, cyprus
Name a country in Europe
france, germany, italy, spain, england=uk=united kingdom=britain=great britain
switzerland, portugal, netherlands=holland
greece, russia, sweden, norway, poland, ireland, belgium, ukraine, austria, denmark, finland, scotland
croatia, hungary, romania, iceland, czech republic=czechia, bulgaria, serbia, wales, turkey=turkiye, albania, vatican city=vatican
slovakia, slovenia, estonia, latvia, lithuania, malta, belarus, luxembourg, bosnia and herzegovina=bosnia, monaco, north macedonia=macedonia, cyprus
andorra, liechtenstein, san marino, moldova, montenegro, kosovo, georgia, armenia, azerbaijan, kazakhstan
Name a state in the USA
california, texas, florida, new york
hawaii, alaska, washington
arizona, georgia, nevada, colorado, virginia, ohio, michigan, new jersey, illinois, massachusetts
utah, oregon, louisiana, alabama, kansas, pennsylvania, tennessee, north carolina, indiana, minnesota, montana, kentucky
oklahoma, missouri, mississippi, south carolina, wisconsin, maryland, iowa, connecticut, new mexico, idaho, maine, arkansas, nebraska
delaware, rhode island, new hampshire, vermont, wyoming, west virginia, north dakota, south dakota
Name an Indian city
mumbai=bombay, delhi=new delhi, bangalore=bengaluru, chennai=madras, kolkata=calcutta, hyderabad
pune, jaipur, ahmedabad
goa, lucknow, chandigarh, surat, kochi=cochin, agra, indore, bhopal, nagpur, varanasi=banaras, patna, noida, gurgaon=gurugram
amritsar, udaipur, mysore=mysuru, kanpur, nashik, vadodara=baroda, guwahati, shimla, dehradun, visakhapatnam=vizag, coimbatore, ranchi, bhubaneswar, rajkot, srinagar, thiruvananthapuram=trivandrum, thane, navi mumbai
jodhpur, raipur, madurai, mangalore=mangaluru, ludhiana, allahabad=prayagraj, gwalior, aurangabad=chhatrapati sambhajinagar, meerut, faridabad, jammu, darjeeling, shillong, gangtok, puri, ujjain, haridwar, rishikesh, kozhikode=calicut, cuttack, jamshedpur, siliguri, vijayawada, kota, ajmer, pondicherry=puducherry
imphal, aizawl, kohima, itanagar, agartala, dibrugarh, bhavnagar, jamnagar, kolhapur, solapur, hubli=hubballi, belgaum=belagavi, warangal, tirunelveli, salem, rourkela, dhanbad, bilaspur, jabalpur, satna, rewa, bikaner, alwar, hisar, panipat, pathankot, thrissur, kannur, kollam, nanded, latur, sangli, satara, tezpur, silchar, leh, bhuj, guntur, nellore, tirupati, vellore, gaya, bhagalpur, muzaffarpur
Name a language
english, hindi, spanish, french
mandarin=chinese, japanese, german
tamil, bengali, marathi, korean, arabic, russian, italian, urdu, punjabi, portuguese, telugu, gujarati
malayalam, kannada, turkish, greek, dutch, sanskrit, swedish, polish, latin, thai, nepali, persian=farsi, vietnamese, hebrew, sign language, assamese, odia=oriya
swahili, norwegian, danish, finnish, hungarian, ukrainian, irish=gaelic, cantonese, konkani, bhojpuri, indonesian, malay, sindhi, kashmiri, sinhala=sinhalese, zulu, afrikaans, romanian, czech, welsh, icelandic, tulu, burmese, filipino=tagalog, pashto, croatian, maithili, haryanvi, rajasthani=marwari
basque, catalan, esperanto, klingon, elvish, quechua, yoruba, igbo, hausa, xhosa, amharic, breton, maltese, luxembourgish, manx, cornish, faroese, yiddish, tibetan, mongolian, khmer, lao, santali, manipuri=meitei, bodo, dogri, khasi, mizo, garo, navajo, maori, hawaiian, inuktitut, tok pisin, estonian, latvian, lithuanian, aramaic, uyghur
Name a currency
rupee, dollar, euro, pound, yen
bitcoin, dirham, yuan=renminbi
won, riyal, franc=swiss franc, peso, ruble=rouble, rand, taka
dinar, baht, ringgit, lira, krona, rial, krone, real, rupiah, shilling, shekel
dong, zloty, forint, ruffiyaa, ngultrum, naira, koruna, kyat, leu, cedi, hryvnia, lev, kuna, ethereum=ether, birr
tugrik, quetzal, lempira, kwacha, dalasi, pula, lek, manat, tenge, som, lari, dram, kip, riel, pataca, balboa, sol, guarani, bolivar, colon, cordoba, gourde, ariary, metical, loti, lilangeni, nakfa, kina, tala, vatu, pa'anga, afghani, dogecoin, leone, kwanza, ouguiya, denar
Name a flower
rose, lotus, sunflower, lily, jasmine, tulip
orchid, marigold, daisy
hibiscus, lavender, daffodil, poppy, dahlia, cherry blossom, chrysanthemum, violet
magnolia, carnation, iris, bluebell, buttercup, dandelion, periwinkle, lilac, hydrangea, peony, petunia, tuberose=rajnigandha, bougainvillea, snowdrop
geranium, begonia, pansy, primrose, snapdragon, foxglove, gerbera, zinnia, gladiolus, forget-me-not=forget me not, honeysuckle, water lily, frangipani=plumeria=champa, crocus, anthurium, cosmos, aster, gardenia, camellia, hyacinth, oleander
edelweiss, bird of paradise, ranunculus, freesia, fuchsia, protea, rafflesia, nasturtium, wisteria, anemone, neelakurinji, brahma kamal, verbena, lobelia, agapanthus, clematis, delphinium, hellebore, cornflower, cyclamen, lupin, amaryllis, alstroemeria, palash, love-in-a-mist, ixora, corpse flower, crossandra, lisianthus, rhododendron, azalea
Name an insect
ant, mosquito, fly=housefly, bee=honeybee, butterfly, cockroach
beetle, grasshopper, dragonfly
wasp, moth, ladybird=ladybug, cricket, termite, caterpillar, firefly=glow worm, bedbug=bed bug
praying mantis=mantis, locust, flea, hornet, louse=lice=head louse, bumblebee, stick insect, silkworm, cicada, aphid=greenfly, fruit fly
dung beetle, earwig, mayfly, stag beetle, weevil, midge=gnat, horsefly, leaf insect, silverfish, damselfly, pond skater=water strider, tsetse fly, stink bug, crane fly=daddy longlegs, fire ant, rhinoceros beetle, scarab beetle=scarab
lacewing, assassin bug, antlion, thrips, caddisfly, hoverfly, cochineal, water boatman, bombardier beetle, mealybug, whitefly, leafhopper, sawfly, botfly, springtail, stonefly, katydid, weta, deathwatch beetle, hercules beetle, froghopper, atlas moth, leafcutter ant, booklouse, scorpionfly, sandfly
Name a car brand
toyota, bmw, audi, mercedes=mercedes-benz=mercedes benz, honda, ferrari, suzuki=maruti=maruti suzuki
tesla, lamborghini, tata=tata motors
ford, hyundai, mahindra, kia, porsche, volkswagen=vw, jaguar, rolls-royce=rolls royce, nissan, bugatti
volvo, land rover=range rover, skoda, renault, lexus, chevrolet, mg, jeep, mazda, bentley, mini, fiat, aston martin, mclaren, maserati, mitsubishi
subaru, peugeot, citroen, cadillac, dodge, buick, chrysler, alfa romeo, byd, infiniti, acura, lotus, pagani, koenigsegg, lincoln, gmc, seat, opel, vauxhall, smart, isuzu, daihatsu, genesis, hummer, dacia, pontiac, saab, force motors=force, hindustan motors=ambassador=hindustan
rimac, lancia, morgan, daewoo, datsun, lada, trabant, delorean, polestar, rivian, lucid, geely, chery, caterham, tvr, ssangyong, holden, oldsmobile, bollinger, hennessey, fisker, maybach, studebaker, ariel, ds, cupra, abarth, premier, proton, perodua, wuling, tatra, noble, spyker, nio, xpeng, triumph
Name something you wear
shirt, t-shirt=tshirt=t shirt, jeans, trousers=pants, shoes=shoe, hat=cap, dress
socks=sock, jacket, saree=sari
watch, shorts, skirt, sweater=jumper, tie, belt, coat, glasses=spectacles, kurta, hoodie, gloves, scarf, underwear
earrings, necklace, sandals=slippers, pyjamas=pajamas, boots, blouse, vest, ring, lehenga, salwar kameez=salwar, sherwani, bra, suit, swimsuit=bikini, bracelet, leggings, blazer, raincoat, helmet, dupatta, dhoti, tights, mask
cardigan, bow tie, apron, lungi, waistcoat, turban, headband, anklet, crop top, overalls, dungarees, bangles=bangle, flip flops, trainers=sneakers, heels=high heels, perfume, tuxedo, jumpsuit, beanie, kimono, poncho, kilt, nightgown=nightie, hijab, uniform, nehru jacket, corset, petticoat, mittens, make-up=makeup
cufflinks, cummerbund, suspenders=braces, toga, monocle, beret, leg warmers, sarong, toupee=wig, ear muffs=earmuffs, mojari=jutti, kolhapuri chappal=kolhapuris, brooch, onesie, ascot, clogs, balaclava, spats, tiara, shrug, mundu, pagdi, bolero, culottes, pashmina, nose pin=nose ring, contact lenses, toe ring, galoshes, fascinator, bandana, cravat, lanyard, dentures, pocket square, hearing aid
Name a piece of furniture
chair, table, bed, sofa=couch, desk
wardrobe=cupboard=almirah, stool, bench
bookshelf=bookcase, dining table, coffee table, armchair, dressing table, drawer=chest of drawers, shelf, cabinet
bunk bed, recliner, bean bag, bedside table=nightstand, rocking chair, tv stand=tv unit, shoe rack, office chair, sofa bed=futon, swing, mirror, cot=crib, sideboard, bar stool, mattress
ottoman, footstool, loveseat, chaise longue=chaise lounge, hammock, charpai=khatiya, high chair, filing cabinet, coat stand=hat stand, side table, deckchair=deck chair, four-poster bed=four poster bed, console table, room divider=screen, diwan=divan, gaming chair, hat rack, pouffe, trunk=chest
credenza, settee, hutch, armoire, bureau, chesterfield, papasan chair=papasan, murphy bed, secretary desk, pew, throne, china cabinet, kotatsu, drinks cabinet=bar cabinet, vanity, tallboy, tuffet, window seat, lectern, wine rack, whatnot, jhoola, trundle bed, drafting table, dentist's chair, banquette, tete-a-tete, barber chair
Name a summer Olympic sport
swimming, football=soccer, hockey=field hockey, gymnastics, basketball, tennis, athletics=running
boxing, wrestling, badminton
archery, shooting, cycling, volleyball, table tennis, weightlifting, diving, javelin=javelin throw, rowing, high jump, long jump, marathon
fencing, golf, judo, taekwondo, sailing, hurdles, water polo, handball, shot put, discus=discus throw, pole vault, skateboarding, surfing, beach volleyball, relay=relay race, rugby=rugby sevens, equestrian=horse riding
triathlon, canoeing=canoe=kayaking, triple jump, hammer throw, decathlon, trampoline=trampolining, steeplechase, climbing=sport climbing, breaking=breakdancing, karate, show jumping, bmx, softball, baseball, race walking=walking, synchronised swimming=artistic swimming=synchronized swimming, heptathlon
modern pentathlon=pentathlon, dressage, rhythmic gymnastics, keirin, omnium, eventing, canoe slalom, tug of war, madison, 3x3 basketball, skeet, croquet, cricket, squash, lacrosse, flag football, pelota, polo, mountain biking, windsurfing, trap shooting, kiteboarding, rope climbing, open water swimming
Name a football club
manchester united=man united=man utd, barcelona=fc barcelona=barca, real madrid, liverpool, chelsea, arsenal
manchester city=man city, psg=paris saint-germain=paris saint germain, juventus
bayern munich=bayern, ac milan=milan, tottenham=spurs=tottenham hotspur, inter milan=inter, borussia dortmund=dortmund, atletico madrid=atletico, ajax, inter miami, al nassr
napoli, leicester city=leicester, everton, newcastle=newcastle united, aston villa, roma=as roma, west ham=west ham united, porto, benfica, celtic, rangers, sevilla, leeds united=leeds, al hilal, mohun bagan, east bengal, kerala blasters, valencia
wolves=wolverhampton wanderers=wolverhampton, crystal palace, fulham, brighton, southampton, lyon, marseille, monaco, bayer leverkusen=leverkusen, lazio, villarreal, sporting=sporting lisbon=sporting cp, boca juniors, river plate, santos, flamengo, galatasaray, fenerbahce, rb leipzig=leipzig, bengaluru fc, mumbai city fc=mumbai city, la galaxy, real sociedad, nottingham forest, burnley, sunderland, al ittihad, brentford, bournemouth
feyenoord, psv=psv eindhoven, atalanta, fiorentina, real betis=betis, athletic bilbao, schalke, wrexham, besiktas, shakhtar donetsk, dynamo kyiv, olympiacos, red star belgrade, anderlecht, club brugge, lille, nice, torino, genoa, getafe, girona, celta vigo, palmeiras, corinthians, sao paulo, gremio, club america, chivas, kaizer chiefs, orlando pirates, al ahly, zamalek, churchill brothers, chennaiyin=chennaiyin fc, fc goa, odisha fc, gokulam kerala, millwall, blackburn=blackburn rovers, hull city, stoke city=stoke, union berlin, st pauli, parma, bologna, udinese, slavia prague, fc copenhagen, malmo, rosenborg, bodo glimt=bodo/glimt, urawa red diamonds, accrington stanley, hearts, hibernian, aberdeen, forest green rovers
Name a Harry Potter character
harry potter=harry, hermione granger=hermione, ron weasley=ron, dumbledore=albus dumbledore, voldemort=lord voldemort=tom riddle, draco malfoy=draco=malfoy
hagrid=rubeus hagrid, severus snape=snape, sirius black=sirius
dobby, ginny weasley=ginny, neville longbottom=neville, professor mcgonagall=mcgonagall=minerva mcgonagall, luna lovegood=luna, fred weasley=fred, george weasley=george, bellatrix lestrange=bellatrix, hedwig
lucius malfoy=lucius, remus lupin=lupin, cedric diggory=cedric, cho chang=cho, dolores umbridge=umbridge, percy weasley=percy, molly weasley=mrs weasley, arthur weasley=mr weasley, peter pettigrew=pettigrew=wormtail, dudley dursley=dudley, lily potter, james potter, moaning myrtle, mad-eye moody=moody=mad eye moody, tonks=nymphadora tonks, fleur delacour=fleur, viktor krum=krum, filch=argus filch, crabbe, goyle, parvati patil, padma patil, buckbeak
seamus finnigan, dean thomas, gilderoy lockhart=lockhart, horace slughorn=slughorn, professor quirrell=quirrell, professor trelawney=trelawney, professor flitwick=flitwick, professor sprout=sprout, vernon dursley=uncle vernon, petunia dursley=aunt petunia, kreacher, griphook, cornelius fudge=fudge, lavender brown, oliver wood, rita skeeter, narcissa malfoy, peeves, nearly headless nick, fawkes, crookshanks, bill weasley, charlie weasley, madam pomfrey, fenrir greyback, nagini, pansy parkinson, fang, fluffy, ollivander, scabbers, barty crouch=barty crouch jr
mundungus fletcher, kingsley shacklebolt, xenophilius lovegood, rufus scrimgeour, regulus black, gregorovitch, grindelwald=gellert grindelwald, aberforth dumbledore, ariana dumbledore, bathilda bagshot, marietta edgecombe, lee jordan, angelina johnson, katie bell, alicia spinnet, colin creevey, justin finch-fletchley, ernie macmillan, hannah abbott, susan bones, cormac mclaggen, blaise zabini, madam hooch, professor binns, winky, aragog, firenze, grawp, stan shunpike, ludo bagman, igor karkaroff, madame maxime, pius thicknesse, antonin dolohov, trevor, norbert=norberta, helena ravenclaw=grey lady, bloody baron, fat lady, teddy lupin, penelope clearwater, nicolas flamel, arabella figg=mrs figg, madam pince, charity burbage, mrs norris, errol, pigwidgeon, hokey, merope gaunt
Name a Pokemon
pikachu, charizard, bulbasaur, charmander, squirtle
mewtwo, eevee, snorlax
jigglypuff, mew, gengar, psyduck, meowth, magikarp, blastoise, raichu, gyarados, lucario, togepi, venusaur
greninja, ditto, onix, dragonite, charmeleon, wartortle, ivysaur, geodude, arcanine, vaporeon, jolteon, flareon, rayquaza, machamp, butterfree, caterpie, pidgey, pidgeot, cubone, lapras, alakazam, umbreon, pichu, zubat, chikorita, koffing, ekans, bidoof, garchomp, torchic, mudkip
articuno, zapdos, moltres, ninetales, vulpix, growlithe, gardevoir, sylveon, espeon, leafeon, glaceon, lugia, ho-oh=ho oh, groudon, kyogre, dialga, palkia, giratina, arceus, blaziken, treecko, totodile, cyndaquil, piplup, chimchar, turtwig, infernape, tyranitar, scizor, scyther, haunter, gastly, abra, machop, diglett, slowpoke, chansey, lickitung, wobbuffet, rowlet, mimikyu, metagross, salamence, absol, staryu, starmie, horsea, goldeen, rattata, oddish, bellsprout, ponyta, rapidash, magnemite, voltorb, electrode, weezing, arbok, sandshrew
porygon, smeargle, unown, sudowoodo, shuckle, delibird, luvdisc, castform, spinda, feebas, milotic, dunsparce, stunfisk, klefki, bruxish, dedenne, chatot, spiritomb, cryogonal, heatmor, durant, dewgong, seaking, exeggutor, tangela, jynx, mr mime, farfetch'd=farfetchd, tauros, kangaskhan, omanyte, kabuto, aerodactyl, hitmonlee, hitmonchan, wailord, slaking, trapinch, flygon, lunatone, solrock, claydol, regigigas, registeel, regirock, regice, deoxys, jirachi, celebi, shaymin, darkrai, cresselia, victini, zoroark, snivy, tepig, oshawott, froakie, fennekin, chespin, litten, popplio, scorbunny, sobble, grookey, zacian, zamazenta, fuecoco, sprigatito, quaxly, koraidon, miraidon, gimmighoul, tinkaton, wooloo, yamper, falinks, trubbish, garbodor, vanillite, munna, audino
Name a shape or type of pasta
spaghetti, macaroni, penne, lasagne=lasagna
fusilli, ravioli, fettuccine=fettuccini
tagliatelle, farfalle=bow tie, linguine=linguini, vermicelli, noodles
rigatoni, tortellini, gnocchi, cannelloni, conchiglie=shells=shell, angel hair=capellini
orzo, orecchiette, pappardelle, bucatini, ditalini, elbow=elbows, alphabet pasta=alphabetti, manicotti, cavatappi, rotini
paccheri, campanelle, casarecce, strozzapreti, gemelli, trofie, cavatelli, radiatori, stelline=stars, rotelle=wheels, mafaldine, tortelloni, agnolotti, garganelli, lumache, calamarata, bigoli, ziti, pici, fregola, cappelletti, spaghettini, culurgiones, mezzelune, lumaconi, tripoline, anelli, maltagliati, malloreddus, sagnarelli, chitarra, filini
Name a dessert or sweet
ice cream, cake=chocolate cake, gulab jamun, brownie, chocolate, rasgulla
tiramisu, cheesecake, jalebi
pudding, cookie=biscuit, donut=doughnut, pie=apple pie, kheer, pastry, halwa=gajar halwa, laddu=ladoo, waffle, pancake, jelly, kulfi, barfi=burfi, cupcake, muffin
mousse=chocolate mousse, custard, rasmalai, macaron, trifle, sundae, candy, tart, fudge, falooda, churros=churro, gelato, peda, kaju katli, mysore pak, creme brulee, crepe, lollipop, sandesh, soan papdi, lava cake=molten lava cake, rabri=rabdi
eclair, profiterole, baklava, panna cotta, meringue, cobbler, crumble=apple crumble, sorbet, souffle, swiss roll, black forest=black forest cake, banana split, sticky toffee pudding, mochi, s'mores=smores, modak, shrikhand, phirni, gingerbread, pavlova, milk cake, cannoli, turkish delight, puran poli, popsicle=ice lolly, rice pudding, bread and butter pudding, fruit salad, malpua, kalakand, cotton candy=candy floss, marshmallow
spotted dick, eton mess, clafoutis, zabaglione, knickerbocker glory, banoffee pie, key lime pie, pecan pie, syllabub, semolina pudding, basbousa, kunafa=knafeh, baked alaska, semifreddo, arctic roll, jam roly-poly=jam roly poly, blancmange, charlotte, mille-feuille=mille feuille, opera cake, sachertorte, lamington, affogato, halo-halo=halo halo, dorayaki, chhena poda, mishti doi, ghevar, imarti, balushahi, payasam, basundi, unniyappam, anarsa, pithe=pitha, langcha, tres leches=tres leches cake, strudel, stollen, panettone, brigadeiro, peach melba, pastel de nata, dobos torte, madeleine, tarte tatin, floating island, battenberg, angel delight, rocky road, choux bun, parfait
Name a drink without alcohol
water, tea=chai, coffee, milk, coke=coca-cola=coca cola=cola, orange juice
lemonade=nimbu pani, pepsi, hot chocolate
lassi, sprite, milkshake, green tea, fanta, buttermilk=chaas, apple juice, coconut water, mango juice=frooti, smoothie, juice, iced tea
red bull, thums up, 7 up=7up=seven up, mountain dew, limca, soda=sparkling water=soda water, sugarcane juice, cappuccino, espresso, latte, cold coffee, thandai, pineapple juice, maaza, gatorade, jaljeera, monster, sherbet=sharbat, almond milk, ginger ale, rooh afza, tomato juice, filter coffee
bubble tea=boba, horlicks, bournvita, mocha, americano, aam panna, kombucha, tonic water, root beer, dr pepper, badam milk, cranberry juice, soy milk, matcha, herbal tea, chamomile tea, appy fizz, mocktail, virgin mojito, watermelon juice, grape juice, oat milk, flat white, macchiato, cocoa, earl grey, slice, turmeric milk=haldi doodh, kokum sherbet, bovril, peppermint tea, black tea, squash, frappuccino, tang, paper boat, slush=slushie
sol kadhi, kanji, sattu=sattu drink, kahwa, ayran, horchata, kvass, yerba mate=mate, ovaltine, irn-bru=irn bru, calpis, kefir, butter tea, neera, bael sherbet, rasna, gold spot, elderflower cordial, prune juice, beetroot juice, carrot juice, egg nog, cream soda, lucozade, ribena, vimto, milo, cortado, turkish coffee, oolong tea, rooibos, hibiscus tea, lapsang souchong, goat's milk=goat milk, camel milk, wheatgrass juice=wheatgrass, switchel, shirley temple, panakam, jigarthanda, chicory coffee, dandelion and burdock, tamarind juice, aloe vera juice
Name a hand or power tool
hammer, screwdriver, saw, drill, spanner=wrench
pliers, axe, knife
scissors, tape measure=measuring tape, chisel, shovel=spade, ladder, chainsaw, sandpaper, file
spirit level=level, crowbar, rake, pickaxe, allen key=hex key, mallet, nail gun, clamp, sander, glue gun, paintbrush, soldering iron, hacksaw, wire cutter=wire cutters, hoe, wheelbarrow, torch=flashlight, utility knife=box cutter=stanley knife
plane=hand plane, trowel, vice=vise, staple gun, angle grinder=grinder, jigsaw, circular saw, multimeter, tweezers, sledgehammer, blowtorch, lathe, router, paint roller, socket wrench=ratchet, secateurs=pruning shears, sickle, machete, jack, bolt cutter=bolt cutters, putty knife, voltage tester=tester, caliper=calipers=vernier caliper, ruler, rivet gun, shears, tin snips, mitre saw=miter saw, band saw=bandsaw, workbench
awl, adze, plumb bob, bradawl, spokeshave, scythe, coping saw, torque wrench, rasp, impact driver, theodolite, chalk line, stud finder, feeler gauge, pipe cutter, tenon saw, auger, mattock, billhook, centre punch=center punch, mitre box, dibber, froe, tap and die, lineman's pliers, micrometer, edger, loppers, bevel, scribe, caulking gun=caulk gun, heat gun, belt sander, reciprocating saw, jackhammer, anvil, tongs, plunger, pitchfork, oscillating tool, wire stripper=wire strippers, combination square, scroll saw
Name a subject you can study
maths=math=mathematics, science, english, history, geography
physics, biology, chemistry
computer science=computers=computer, art, economics, hindi, psychology, music, law, medicine, engineering, sociology, political science=politics, pe=physical education
philosophy, accounting=accounts=accountancy, business=business studies, drama=theatre, french, literature=english literature, sanskrit, statistics, architecture, journalism, design=graphic design, civics, environmental science=evs, management, marketing, astronomy, film studies=film, commerce, anthropology, fashion design=fashion
archaeology, geology, linguistics, nursing, dentistry, pharmacy, home science=home economics, religious studies=religion=theology, spanish, german, latin, photography, animation, biotechnology, finance, education, genetics, microbiology, zoology, botany, international relations, data science, moral science, criminology, media studies, dance, creative writing, veterinary science, agriculture, neuroscience, robotics, hotel management=hospitality, algebra, geometry, calculus
astrophysics, biochemistry, forensic science, gender studies=women's studies, classics, epidemiology, oceanography, meteorology, cryptography, palaeontology=paleontology, library science, musicology, egyptology, actuarial science, aerospace engineering, marine biology, mechanical engineering, logic, demography, ethics, ecology, urban planning, game design, nutrition, physiotherapy, textile design, viniculture, ornithology, entomology, theology, mycology, museum studies, cartography, calligraphy, seismology, rhetoric, semiotics, toxicology, fine art=fine arts, heraldry
Name a video game
minecraft, gta=grand theft auto=gta 5=gta v=gta vice city=gta san andreas=gta 6, fortnite, pubg=bgmi, mario=super mario=super mario bros, fifa=ea fc, call of duty=cod
roblox, among us, candy crush=candy crush saga
free fire, pokemon go, subway surfers, temple run, clash of clans, tetris, pac-man=pacman, angry birds, valorant, counter-strike=counter strike=csgo=cs go, mario kart, the sims=sims, god of war, clash royale, league of legends=lol
overwatch, zelda=the legend of zelda=breath of the wild, sonic=sonic the hedgehog, red dead redemption=red dead redemption 2=rdr2, the last of us=last of us, assassin's creed, apex legends, rocket league, spider-man=spiderman, halo, street fighter, mortal kombat, dota=dota 2, elden ring, fruit ninja, flappy bird, tekken, resident evil, need for speed, chess, wii sports, skyrim=elder scrolls, plants vs zombies, world of warcraft=wow, the witcher=witcher=witcher 3, cyberpunk 2077=cyberpunk, genshin impact, stardew valley, age of empires, animal crossing, far cry, uncharted, fall guys, ludo king, contra, hill climb racing
half-life=half life, portal=portal 2, doom, dark souls, final fantasy, metal gear solid, bioshock, hollow knight, undertale, terraria, cuphead, hades, limbo, celeste, splatoon, metroid, kirby, smash bros=super smash bros, donkey kong, space invaders, crash bandicoot, tomb raider, hitman, silent hill, bloodborne, sekiro, ghost of tsushima, horizon zero dawn, death stranding, forza=forza horizon, gran turismo, guitar hero, rainbow six siege, destiny, diablo, starcraft, team fortress 2, left 4 dead, dead by daylight, phasmophobia, it takes two, max payne, igi=project igi, prince of persia, wwe 2k, nba 2k, ea cricket=cricket 07, road rash, baldur's gate=baldur's gate 3, cut the rope, jetpack joyride, doodle jump, geometry dash, wordle, pong, snake, solitaire, minesweeper, bully, sleeping dogs, palworld, helldivers=helldivers 2
katamari damacy=katamari, disco elysium, outer wilds, return of the obra dinn=obra dinn, psychonauts, ico, shadow of the colossus, okami, earthbound, chrono trigger, journey, firewatch, what remains of edith finch, papers please, untitled goose game, slay the spire, balatro, vampire survivors, factorio, rimworld, dwarf fortress, kerbal space program, subnautica, no man's sky, braid, super meat boy, inside, gris, spiritfarer, tunic, inscryption, stray, nier automata=nier, persona=persona 5, yakuza, bayonetta, devil may cry, castlevania, mega man, earthworm jim, lemmings, worms, rollercoaster tycoon, theme hospital, black and white, monkey island, grim fandango, myst, q-bert=qbert, frogger, galaga, asteroids, centipede, bubble bobble, dig dug, paperboy, excitebike, duck hunt, pitfall, zork, oregon trail, banjo-kazooie=banjo kazooie, spyro, rayman, jak and daxter, ratchet and clank, sly cooper, raji, unpacking, animal well, clair obscur=expedition 33=clair obscur expedition 33
Name a TV series
friends, game of thrones, breaking bad, stranger things, squid game, the office=office
money heist, peaky blinders, sherlock
big bang theory=the big bang theory, taarak mehta ka ooltah chashmah=tmkoc=taarak mehta, mirzapur, sacred games, the family man=family man, how i met your mother=himym, the crown, wednesday, lucifer, brooklyn nine-nine=brooklyn nine nine=brooklyn 99, the simpsons=simpsons, dark, prison break, narcos, suits, modern family, scam 1992, the boys
panchayat, kota factory, cid, black mirror, better call saul, vikings, the walking dead=walking dead, bridgerton, house of the dragon, loki, ted lasso, chernobyl, the vampire diaries=vampire diaries, euphoria, riverdale, succession, the last of us, gossip girl, grey's anatomy, house=house md, the witcher=witcher, dexter, the mandalorian=mandalorian, supernatural, family guy, rick and morty, south park, naruto, death note, attack on titan, one piece, farzi, delhi crime, paatal lok, aspirants, sarabhai vs sarabhai, kyunki saas bhi kabhi bahu thi, shaktimaan, mr bean, doraemon, tom and jerry, kapil sharma show=the kapil sharma show, bigg boss, shark tank, masterchef, the bear, adolescence
the sopranos=sopranos, the wire, mad men, true detective, fargo, ozark, mindhunter, the good place=good place, parks and recreation=parks and rec, community, arrested development, seinfeld, frasier, two and a half men, downton abbey, doctor who, top gear, black books, fleabag, killing eve, westworld, severance, shameless, the queen's gambit=queen's gambit, lupin, elite, baby reindeer, made in heaven, rocket boys, jamtara, asur, special ops, tvf pitchers=pitchers, permanent roommates, khichdi, hum paanch, malgudi days, ramayan, mahabharat, byomkesh bakshi, flames, aarya, gullak, kohrra, jubilee, heeramandi, demon slayer, jujutsu kaisen, dragon ball z=dragon ball, avatar the last airbender=avatar, arcane, bojack horseman, futurama, spongebob squarepants=spongebob, scooby-doo=scooby doo, ben 10, phineas and ferb, hannah montana, full house, baywatch, lost, the 100, arrow, the flash, smallville, homeland, 24, yellowstone, outlander, shogun, the white lotus=white lotus, only murders in the building, schitt's creek, heartstopper, sex education, derry girls, the inbetweeners=inbetweeners, line of duty, luther, broadchurch
twin peaks, the x-files=x-files=the x files=x files, band of brothers, the leftovers=leftovers, deadwood, six feet under, firefly, battlestar galactica, fawlty towers, blackadder, only fools and horses, dad's army, yes minister, yes prime minister, peep show, spaced, father ted, the it crowd=it crowd, the thick of it=thick of it, veep, barry, atlanta, russian doll, maniac, patriot, halt and catch fire, mr robot, hannibal, utopia, dekh bhai dekh, hum log, buniyaad, fauji, circus, wagle ki duniya, surabhi, chandrakanta, vikram aur betaal, flop show, tehkikaat, karamchand, office office, tu tu main main, shrimaan shrimati, hip hip hurray, just mohabbat, son pari, shararat, karishma ka karishma, hatim, bournvita quiz contest, m*a*s*h=mash, cheers, columbo, murder she wrote, the twilight zone=twilight zone, star trek, knight rider, the a-team=a-team=the a team, macgyver, alf, moomins=the moomins, thunderbirds, cowboy bebop, neon genesis evangelion=evangelion, monster, mushishi, over the garden wall, gravity falls, adventure time, bluey, reply 1988, crash landing on you, borgen, the bridge, call my agent, fauda, babylon berlin, slow horses, taskmaster
Name something in a bathroom
toilet=commode, soap, towel, shower, toothbrush, sink=washbasin=basin, mirror
shampoo, toothpaste, bathtub=bath
bucket, tap=faucet, mug, toilet paper=toilet roll, conditioner, comb=hairbrush, razor, geyser=water heater, face wash, body wash=shower gel
jet spray=health faucet=bidet=hand shower, bath mat=mat, loofah, mouthwash, shower curtain, toilet brush, moisturiser=body lotion=moisturizer=lotion, window, exhaust fan, hair dryer=hairdryer, light, dustbin=bin, towel rail=towel rack=towel rod, shaving foam=shaving cream, tiles=tile, handwash=hand wash, hook, dental floss=floss, bathrobe=robe, water, door
cabinet=medicine cabinet, weighing scale=scales=weighing scales, plunger, nail clippers=nail cutter, tweezers, cotton buds=ear buds=q-tips, sponge, flush=cistern, soap dish, rubber duck, laundry basket, pumice stone, slippers, perfume, toothbrush holder, drain=plughole, air freshener, stool=plastic stool, makeup, toilet seat, hair oil, trimmer, washcloth=flannel, bath bomb, detergent, washing machine, towel ring, deodorant, sanitary pads=tampons, toilet cleaner=harpic, wiper=squeegee, candle
shower cap, tongue cleaner=tongue scraper, bath salts, plug, back scrubber, grout, limescale, ballcock, radio, magazine, bath pillow, facecloth, eyelash curler, water flosser, curling iron, nail file, earwax remover, shaving brush, alum, newspaper, thermometer, loo roll holder=toilet roll holder, overflow pipe, lizard, spider, mould=mold, antiseptic=dettol, hot water bottle, first aid kit, naphthalene balls=mothballs, silica gel, s-trap=u-bend=u bend, showerhead=shower head, hair curlers, denture glass, contact lens solution, grab rail, medicine, bubble bath, retainer, shower radio
Name a reptile or amphibian
snake, lizard, crocodile, frog, turtle, tortoise
chameleon, alligator, toad
cobra=king cobra, python, gecko, iguana, komodo dragon, anaconda, dinosaur, rattlesnake, salamander, viper
newt, boa constrictor=boa, black mamba=mamba, tadpole, bearded dragon, sea turtle, axolotl, monitor lizard, gharial, krait, skink, poison dart frog, bullfrog, adder, sea snake, garter snake, tree frog
caiman, russell's viper, rat snake, corn snake, coral snake, gila monster, leatherback turtle=leatherback, snapping turtle, giant tortoise=galapagos tortoise, leopard gecko, fire salamander, t-rex=tyrannosaurus rex=tyrannosaurus, velociraptor, pterodactyl, cane toad, copperhead, grass snake, anole, chuckwalla, taipan, puff adder, saw-scaled viper, star tortoise, olive ridley=olive ridley turtle, terrapin, green turtle, hawksbill turtle, sidewinder, sand boa, blue-tongued skink, goliath frog, milk snake, kingsnake
tuatara, caecilian, olm, thorny devil, basilisk, frilled lizard, hellbender, mudpuppy, surinam toad, glass frog, slow worm=slowworm, sungazer, gaboon viper, bushmaster, fer-de-lance=fer de lance, boomslang, mata mata, horned toad=horned lizard, flying dragon=draco lizard, uromastyx, siren, amphiuma, midwife toad, tomato frog, purple frog, glass lizard, tegu, hognose snake, slider=red-eared slider, loggerhead turtle=loggerhead, pacman frog, crocodile monitor, reticulated python, vine snake, tokay gecko, death adder, natterjack toad, spectacled caiman
Name a wild animal found in Africa
lion, elephant, giraffe, zebra, cheetah, hippo=hippopotamus, rhino=rhinoceros
leopard, gorilla, hyena
crocodile, monkey, chimpanzee=chimp, ostrich, buffalo, meerkat, antelope, snake, deer, baboon, camel, gazelle, wildebeest
warthog, jackal, flamingo, vulture, lemur, impala, mandrill, honey badger, wild dog=african wild dog, python, fox, eagle, penguin, porcupine, black mamba, tortoise, bat, hare
okapi, aardvark, kudu, oryx, springbok, pangolin, mongoose, caracal, serval, bushbaby=galago, eland, secretary bird, colobus monkey=colobus, bonobo, scorpion, gemsbok, chameleon, hartebeest, civet, hornbill, fennec fox=fennec, vervet monkey, marabou stork, dik-dik=dik dik, tsetse fly, bongo, otter, guinea fowl, puff adder, cape buffalo, hedgehog, stork, pelican, weaver bird, dung beetle, goliath frog, steenbok, waterbuck, topi
aardwolf, shoebill, fossa, aye-aye=aye aye, gerenuk, klipspringer, bat-eared fox, genet, addax, zorilla, sitatunga, hyrax=rock hyrax, drill, bushpig, nyala, duiker, suricate, patas monkey, gelada, sifaka, tenrec, ethiopian wolf, nile monitor, gaboon viper, manatee, dugong, potto, springhare, naked mole rat=naked mole-rat, elephant shrew, dwarf crocodile, grysbok, lechwe, bontebok, red river hog, grey crowned crane=crowned crane, lilac-breasted roller, oxpecker, barbary macaque, barbary sheep, dama gazelle, lungfish, boomslang, blesbok, roan antelope, sable antelope, turaco, giant eland
Name a Hindu god or goddess
shiva=shiv=mahadev, krishna, ganesha=ganesh=ganpati, hanuman, rama=ram, vishnu
lakshmi=laxmi, durga, saraswati
parvati, brahma, kali, indra, surya, kartikeya=murugan=skanda=kartik, sita, radha, agni
yama=yamraj, varuna=varun, vayu, shani=shani dev, jagannath, balaji=venkateswara=tirupati balaji=venkatesh, narasimha, kuber=kubera, kamadeva=kaamdev, ganga, chandra, santoshi maa=santoshi mata, vishwakarma, balarama=balaram, parashurama=parshuram, sati
ayyappa=ayyappan, vamana, matsya, kurma, varaha, kalki, bhairava=bhairav=kaal bhairav, annapurna, gayatri, vitthal=vithoba, khandoba, kamakhya, nataraja, manasa, sheetala=shitala mata, dhanvantari, rahu, ketu, mohini, yamuna, garuda, nandi, shesha=sheshnag, meenakshi, vaishno devi=vaishnavi, rukmini, chamunda, tulsi, ardhanarishvara, dattatreya, bhumi=bhudevi, rudra, chhathi maiya
ashvins=ashwini kumar, pushan, aditi, savitr, ushas=usha, mitra, aryaman, tvashtr=tvashta, brihaspati, budha, mangala=mangal, shukra, soma, rati, hayagriva, harihara, tara, chhinnamasta, dhumavati, bagalamukhi, matangi, kamala, bhuvaneshwari, tripura sundari=lalita, katyayani, kushmanda, shailputri, brahmacharini, chandraghanta, skandamata, kalaratri, mahagauri, siddhidatri, mariamman, jhulelal, aranyani, nirrti, parjanya, chitragupta, swaha, yami, kamadhenu, revanta, aruna, ayyanar, renuka=yellamma, banashankari, narmada, shakambhari, bhadrakali, veerabhadra, khodiyar
Name a character from the Mahabharata
arjuna=arjun, krishna, bhima=bheem=bhim, duryodhana=duryodhan, karna=karn, draupadi, yudhishthira=yudhishthir=yudhisthir
bhishma=bhishm, nakula=nakul, sahadeva=sahadev
dronacharya=drona, shakuni, dhritarashtra, gandhari, kunti, abhimanyu, dushasana=dushasan, ashwatthama
eklavya=ekalavya, pandu, vidura=vidur, ghatotkacha=ghatotkach, subhadra, balarama=balaram, sanjaya=sanjay, ganga, shikhandi, kripacharya=kripa, satyavati, shantanu, amba, madri, ved vyasa=vyasa=vyas, barbarik
hidimba=hidimbi, jarasandha, shishupala=shishupal, jayadratha=jayadrath, drupada=drupad, dhrishtadyumna, uttara=uttaraa, virata=virat, kichaka=keechak, parikshit, ambika, ambalika, vichitravirya, chitrangada, ulupi, parashurama=parshuram, hanuman, shalya, vikarna, satyaki, adhiratha, radha, dushala, rukmini, janamejaya, indra, sudama, yama, surya
babruvahana, iravan=aravan, bhurishravas, kritavarma, yuyutsu, lakshmana=laxman kumara, bhagadatta, susharma, kirmira, bakasura, hidimb=hidimbasura, alambusha, chekitana, uttar=uttara kumara, sudeshna, bhanumati, vrishaketu, vrishasena, takshaka, chitrasena, maya=mayasura, samba, pradyumna, kacha, devayani, yayati, sharmishtha, puru, dushyanta, shakuntala, bharata, astika, ugrashravas, devavrata, purochana, virochana, nala, damayanti, savitri, satyavan, urvashi, dhaumya, lomasha, prativindhya, sutasoma, shrutakarma, shatanika, shrutasena, kripi
Name a Greek or Roman god, goddess or hero
zeus, hercules=heracles, poseidon, hades, athena, apollo
aphrodite, medusa, achilles
ares, hera, hermes, venus, mars, jupiter, cupid=eros, artemis, perseus, neptune
dionysus, persephone, atlas, mercury, odysseus=ulysses, demeter, hephaestus, prometheus, pluto, minerva, diana, icarus, pandora, saturn, cronus=kronos, theseus, nike, orpheus, bacchus, vulcan, juno, gaia, minotaur, helios
hestia, pan, vesta, ceres, narcissus, helen of troy=helen, jason, hector, nyx, rhea, uranus, hypnos, morpheus, janus, aurora, hecate, charon, nemesis, calypso, circe, medea, ajax, paris, agamemnon, psyche, echo, adonis, cerberus, pegasus, daedalus, midas, oedipus, triton, atalanta, tyche, fortuna, selene, luna, sol, sisyphus, tantalus, penelope, cassandra, aeneas, faunus
bellerophon, hebe, iris, eris, thanatos, asclepius, leto, themis, mnemosyne, oceanus, hyperion, coeus, iapetus, tethys, phoebe, castor, pollux, ganymede, pygmalion, galatea, eurydice, actaeon, arachne, leda, io, europa, callisto, daphne, hyacinthus, silenus, priapus, enyo, phobos, deimos, clotho, lachesis, atropos, calliope, clio, thalia, urania, terpsichore, melpomene, cloacina, terminus, pomona, vertumnus, quirinus, bellona, libitina, silvanus, flora, romulus, remus, proteus, nereus, amphitrite, boreas, zephyrus=zephyr, notus, aeolus, antigone, electra, phaedra, ariadne, chiron, argus, hippolyta, meleager, tiresias, menelaus, patroclus, diomedes, nestor, momus, epimetheus, phaethon, polyphemus
Name something you find in an office or classroom
pen, pencil, computer=laptop, chair, desk=table, book, blackboard=whiteboard=board
notebook=copy, eraser=rubber, printer
stapler, chalk, bag=school bag, ruler=scale, paper, teacher=boss, calculator, scissors, marker, clock, projector, phone, file=folder, duster, sharpener
fan, highlighter, glue=glue stick, sticky notes=post-it notes=post it notes, keyboard, mouse, monitor=screen, paper clip=paper clips, map, globe, bin=dustbin, calendar, tape=sellotape, charger, lunch box=tiffin, water bottle, cupboard, coffee machine, window, student, ac=air conditioner, uniform, chart, geometry box=compass box, colleague=employee
hole punch=punching machine, photocopier=xerox machine, shredder, envelope, notice board, drawing pin=pushpin=thumb tack, compass, protractor, crayons, id card, whitener=correction fluid, filing cabinet, rubber band, dictionary, diary, paperweight, water cooler, timetable, attendance register=register, locker, pen stand=pen holder, scanner, lamp, plant, microscope, router, pencil case, meeting room, telephone, stamp, clipboard, headphones, speaker, set square, staples, microwave, fire extinguisher, podium
laminator, guillotine=paper cutter, binder clip=bulldog clip, carbon paper, label maker, staple remover, ring binder, abacus, overhead projector, whoopee cushion, bunsen burner, skeleton, ink cartridge=toner, franking machine, rolodex, stress ball, swivel chair, hdmi cable, extension cord, laser pointer, suggestion box, dot matrix printer, treasury tag, cctv=camera, flipchart=flip chart, ping pong table, bean bag, dongle, blotting paper, letter opener, tipp-ex=tippex, prism, chewing gum under the desk=chewing gum, swipe card, fountain pen, detention slip, visitor badge, ink pad, newton's cradle, magnifying glass
Name a horror or ghost film
the conjuring=conjuring, annabelle, it, the exorcist=exorcist, the nun=nun, insidious
bhool bhulaiyaa, stree, scream
the ring=ring, the grudge=grudge, saw, halloween, a nightmare on elm street=nightmare on elm street, the shining=shining, psycho, a quiet place=quiet place, tumbbad, raaz, bhoot, get out, friday the 13th, paranormal activity, final destination, child's play=chucky
1920, hereditary, sinister, smile, evil dead=the evil dead, the texas chainsaw massacre=texas chainsaw massacre, us, train to busan, alien, the blair witch project=blair witch project, midsommar, bulbbul, pari, go goa gone, ragini mms, shaitaan, munjya, wrong turn, bird box, m3gan=megan, lights out, the omen=omen, poltergeist, carrie, orphan, jaws, darna mana hai, 13b, ghostbusters, dracula, chandramukhi, the babadook=babadook, zombieland, world war z, the others=others, terrifier, talk to me, barbarian
bhediya, bhoot police, roohi, makdee, mahal, veerana, purana mandir, raat, ek thi daayan, darling, kanchana, manichithrathazhu, aranmanai, romancham, bramayugam, ezra, the sixth sense=sixth sense, nope, the witch=witch, the lighthouse=lighthouse, it follows, rec, the descent=descent, 28 days later, dawn of the dead, night of the living dead, the mummy=mummy, frankenstein, nosferatu, the birds=birds, rosemary's baby, the amityville horror=amityville horror, hellraiser, candyman, the fly=fly, an american werewolf in london=american werewolf in london, oculus, mama, ouija, the purge=purge, hush, don't breathe, fear street, x, pearl, sinners, longlegs, black phone=the black phone, the boy=boy, truth or dare, happy death day, drag me to hell, 1408, the cabin in the woods=cabin in the woods, hostel, the strangers=strangers, silent hill, resident evil, jennifer's body, let the right one in, the wailing=wailing, shutter, ju-on=ju on
suspiria, the wicker man=wicker man, don't look now, the haunting=haunting, possession, eraserhead, audition, ringu, pulse=kairo, cure, a tale of two sisters=tale of two sisters, noroi=noroi the curse, hausu=house, kwaidan, onibaba, the thing=thing, the fog=fog, black christmas, peeping tom, eyes without a face, carnival of souls, the cabinet of dr caligari=cabinet of dr caligari, freaks, cat people, the changeling=changeling, trick 'r treat=trick r treat, creep, lake mungo, the autopsy of jane doe=autopsy of jane doe, saint maud, relic, his house, host, under the shadow, the orphanage=orphanage, the devil's backbone=devil's backbone, martyrs, raw, titane, the substance=substance, ginger snaps, dog soldiers, shaun of the dead, what we do in the shadows, tremors, gremlins, arachnophobia, critters, leprechaun, phantasm, re-animator=reanimator, society, tetsuo=tetsuo the iron man, bandh darwaza, do gaz zameen ke neeche, jaani dushman, kohraa, bees saal baad, woh kaun thi, gehrayee, phoonk, vaastu shastra, naina, krishna cottage, kaalo, chhorii, kothanodi, aamis, boothakaalam, churuli, maya, pizza, demonte colony, ghost stories, haunted 3d=haunted, alone, ragini mms 2, horror story, 404
`;
  const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9+# ]+/g, " ").replace(/^(a|an|the) /, "").replace(/\s+/g, " ").trim();
  const UP = new Set("sql html css php r c apl awk glsl up mp uae uk usa bmw mg byd gmc tvr ds psg psv gta pubg fifa cid wwe nba lol rb ac fc la as pe ac id dj tv bmx uefa ufo igi gt hdmi ms kl vvs rp ck mash".split(" "));
  const KEEP = { "ms marvel": "Ms Marvel", "as roma": "AS Roma", it: "It", us: "Us", "ek thi daayan": "Ek Thi Daayan" };
  const nice = (t) => KEEP[t] || t.split(" ").map((w, i) => (UP.has(w) ? w.toUpperCase() : i && ["of", "the", "and", "in", "to", "is", "with", "a", "on", "for", "de", "ki", "ka", "ke", "se"].includes(w) ? w : w.replace(/^[a-z]|-[a-z]/g, (x) => x.toUpperCase()))).join(" ");
  const lines = RAW.trim().split("\n"), QUESTIONS = [];
  for (let i = 0; i < lines.length; i += 7) {
    const map = new Map(), best = [];
    lines.slice(i + 1, i + 7).forEach((l, t) => l.split(",").forEach((x) => { const names = x.trim().split("="); for (const n of names) if (!map.has(plain(n))) map.set(plain(n), { name: nice(names[0]), t }); (best[t] ||= []).push(nice(names[0])); }));
    QUESTIONS.push({ q: lines[i], map, best });
  }
  const gap = (a, b) => { // letters to fix, counting a swap as one
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  };
  function check(k, text) {
    const { map } = QUESTIONS[k], a = plain(text); if (!a) return null;
    for (const x of [a, a.replace(/s$/, ""), a + "s", a.replace(/es$/, ""), a.replace(/ies$/, "y"), a.replace(/ /g, "")]) if (map.has(x)) return map.get(x);
    let hit = null, low = 9; const room = a.length >= 11 ? 2 : a.length >= 5 ? 1 : 0;
    const digits = (x) => x.replace(/\D/g, "");
    if (room) for (const [n, v] of map) if (digits(n) === digits(a) && Math.abs(n.length - a.length) <= room) { const g = gap(a, n); if (g < low) { low = g; hit = v; } }
    return low <= room ? hit : null;
  }
module.exports = { TIERS, QUESTIONS, check, plain };