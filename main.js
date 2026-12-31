const builder = require("structure.builder");
const creep = require("creep.control");
const memory = require("utility.memory");
const quartermaster = require("creep.quartermaster");
const remote = require("creep.remote");
const spawn = require("structure.spawn");
const tower = require("structure.tower");

module.exports.loop = function () {
	//console.log("<-----| Tick [" + Game.time + "] |----->");
	// Memory Cleanup
	memory.clear();

	// Setup Map
	if (!Memory.map) {
		Memory.map = {};
	}

	// Check for remotes
	remote.update_remote_list();

	// Creep Control
	creep.main();

	// Loop Through Rooms
	for (let room_name in Game.rooms) {
		let room = Game.rooms[room_name];

		// Skip rooms we don't have colonies in
		let spawn_count = room.find(FIND_MY_SPAWNS).length;
		if (!room.memory.core && spawn_count == 0) {
			continue;
		}

		// Setup Room Memory
		memory.set_up(room);

		// Check for missing Spawns
		if (spawn_count < room.memory.spawns.length) {
			// Try to rebuild missing Spawns
			builder.create_construction_sites(room, "spawns", STRUCTURE_SPAWN);
		}

		// Tower Control
		tower.fire(room);

		// Spawn Control
		spawn.main(room);

		// Link Control
		let link_coords = [];
		room.memory.links.forEach(function (link_coord) {
			link_coords.push(link_coord);
		});
		let core_link_coord = link_coords.shift();
		link_coords.forEach(function (link_coord) {
			let link = quartermaster.get_structure(
				room,
				link_coord,
				STRUCTURE_LINK,
			);
			if (link) {
				if (link.cooldown == 0) {
					let core_link = quartermaster.get_structure(
						room,
						core_link_coord,
						STRUCTURE_LINK,
					);
					if (core_link) {
						if (
							core_link.store.getFreeCapacity(RESOURCE_ENERGY) >=
							link.store[RESOURCE_ENERGY]
						) {
							link.transferEnergy(core_link);
						}
					}
				}
			}
		});

		// Active Defence Check
		//creep.active_defence_check(room);

		// Construction
		builder.place_towers(room);
		builder.place_walls(room);
		builder.place_storage(room);
		builder.place_links(room);
		builder.place_spawns(room);
	}
	/*console.log(
		"CPU this tick: " + Game.cpu.getUsed() + "/" + Game.cpu.tickLimit,
	);*/
};
