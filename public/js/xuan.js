// Retrieve and filter tasks
// Works with the filter controls and the task table in index.html

var currentFilterRequest = null; // the request that is still waiting for a reply

// Stop task data from being read as HTML
function escapeFilterText(text) {
    return String(text === undefined || text === null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Show a message above the table (red for errors, green for success)
function showFilterMessage(text, isError) {
    var message = document.getElementById('page-message');
    message.style.color = isError ? '#a32121' : '#176b3a';
    message.textContent = text;
}

// Show a message inside the table (for example when there are no results)
function showFilterTableMessage(text) {
    document.getElementById('task-list').innerHTML =
        '<tr><td colspan="5" class="empty-state">' + escapeFilterText(text) + '</td></tr>';
}

function retrieveTasks() {
    var response = "";

    // Get the filter values from the form
    var category = document.getElementById("filter-category").value;
    var priority = document.getElementById("filter-priority").value;
    var status = document.getElementById("filter-status").value;
    var deadlineFrom = document.getElementById("filter-deadline-from").value;
    var deadlineTo = document.getElementById("filter-deadline-to").value;
    var sort = document.getElementById("sort-by").value; // e.g. "deadline:asc"

    // Validate the deadline range before sending the request
    if (deadlineFrom != "" && deadlineTo != "" && deadlineFrom > deadlineTo) {
        showFilterMessage('The "Deadline from" date cannot be later than the "Deadline to" date.', true);
        return; // Stop execution if validation fails
    }

    // Only add the filters that the user chose to the URL
    var params = [];
    if (category != "") params.push("category=" + encodeURIComponent(category));
    if (priority != "") params.push("priority=" + encodeURIComponent(priority));
    if (status != "") params.push("status=" + encodeURIComponent(status));
    if (deadlineFrom != "") params.push("deadlineFrom=" + encodeURIComponent(deadlineFrom));
    if (deadlineTo != "") params.push("deadlineTo=" + encodeURIComponent(deadlineTo));
    if (sort != "") {
        params.push("sortBy=" + encodeURIComponent(sort.split(":")[0]));
        params.push("order=" + encodeURIComponent(sort.split(":")[1]));
    }

    var url = "/api/tasks";
    if (params.length > 0) {
        url += "?" + params.join("&");
    }

    // Cancel the previous request so an old reply cannot replace a newer one
    if (currentFilterRequest != null) {
        currentFilterRequest.abort();
    }

    // Configure the request to GET data from /api/tasks
    var request = new XMLHttpRequest();
    currentFilterRequest = request;
    request.open("GET", url, true);
    request.setRequestHeader('Content-Type', 'application/json');

    // Define what happens when the server responds
    request.onload = function () {
        response = JSON.parse(request.responseText);

        if (request.status == 200) {
            if (response.length == 0) {
                // No tasks have been created yet
                showFilterTableMessage("No tasks yet. Click + Add Task to create one.");
                showFilterMessage("", false);
                return;
            }

            // Success: show the matching tasks in the table
            var html = '';
            for (var i = 0; i < response.length; i++) {
                html += '<tr>' +
                    '<td>' + escapeFilterText(response[i].title) + '</td>' +
                    '<td>' + escapeFilterText(response[i].category) + '</td>' +
                    '<td>' + escapeFilterText(response[i].priority) + '</td>' +
                    '<td>' + escapeFilterText(response[i].deadline) + '</td>' +
                    '<td>' + escapeFilterText(response[i].status) + '</td>' +
                '</tr>';
            }
            document.getElementById('task-list').innerHTML = html;
            showFilterMessage('Showing ' + response.length + ' task(s).', false);
        } else if (request.status == 404) {
            // Filters were used but no task matches
            showFilterTableMessage(response.message);
            showFilterMessage("", false);
        } else {
            // Invalid filter or server error
            showFilterMessage(response.message || 'Unable to retrieve tasks.', true);
        }
    };

    request.onerror = function () {
        showFilterMessage('Unable to connect to the server.', true);
    };

    request.send();
}

// Clear all the filters and show every task again
function resetFilters() {
    document.getElementById("filter-category").value = "";
    document.getElementById("filter-priority").value = "";
    document.getElementById("filter-status").value = "";
    document.getElementById("filter-deadline-from").value = "";
    document.getElementById("filter-deadline-to").value = "";
    document.getElementById("sort-by").value = "";
    retrieveTasks();
}

// Retrieve the tasks again whenever the user changes a filter
var filterControlIds = ["filter-category", "filter-priority", "filter-status",
    "filter-deadline-from", "filter-deadline-to", "sort-by"];

for (var i = 0; i < filterControlIds.length; i++) {
    document.getElementById(filterControlIds[i]).addEventListener("change", retrieveTasks);
}

document.getElementById("reset-filters-button").addEventListener("click", resetFilters);

// When a new task is created, refresh the table so the active filters still apply
document.addEventListener("taskmate:task-created", retrieveTasks);