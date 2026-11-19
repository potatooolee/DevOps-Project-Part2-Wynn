// Retrieve and filter tasks.
// appendTask() is defined in public/index.html.
// It creates each row with the Update and Delete buttons.

var currentFilterRequest = null;

function escapeFilterText(text) {
    return String(text === undefined || text === null ? "" : text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function showFilterMessage(text, isError) {
    var message = document.getElementById("page-message");

    message.style.color = isError ? "#a32121" : "#176b3a";
    message.textContent = text;
}

function showFilterTableMessage(text) {
    document.getElementById("task-list").innerHTML =
        '<tr><td colspan="6" class="empty-state">' +
        escapeFilterText(text) +
        "</td></tr>";
}

function retrieveTasks() {
    var category = document.getElementById("filter-category").value;
    var priority = document.getElementById("filter-priority").value;
    var status = document.getElementById("filter-status").value;
    var deadline = document.getElementById("filter-deadline").value;
    var sort = document.getElementById("sort-by").value;

    var params = [];

    if (category !== "") {
        params.push("category=" + encodeURIComponent(category));
    }

    if (priority !== "") {
        params.push("priority=" + encodeURIComponent(priority));
    }

    if (status !== "") {
        params.push("status=" + encodeURIComponent(status));
    }

    if (deadline !== "") {
        params.push("deadline=" + encodeURIComponent(deadline));
    }

    if (sort !== "") {
        var sortParts = sort.split(":");

        params.push("sortBy=" + encodeURIComponent(sortParts[0]));
        params.push("order=" + encodeURIComponent(sortParts[1]));
    }

    var url = "/api/tasks";

    if (params.length > 0) {
        url += "?" + params.join("&");
    }

    // Cancel the previous filter request.
    if (currentFilterRequest !== null) {
        currentFilterRequest.abort();
    }

    var request = new XMLHttpRequest();
    currentFilterRequest = request;

    request.open("GET", url, true);
    request.setRequestHeader("Accept", "application/json");

    request.onload = function () {
        // Ignore an outdated response.
        if (currentFilterRequest !== request) {
            return;
        }

        currentFilterRequest = null;

        var response;

        try {
            response = JSON.parse(request.responseText);
        } catch (error) {
            showFilterMessage(
                "The server returned an invalid response.",
                true
            );
            return;
        }

        if (request.status === 200) {
            if (!Array.isArray(response)) {
                showFilterMessage(
                    "The server returned an invalid task list.",
                    true
                );
                return;
            }

            if (response.length === 0) {
                var hasFilters =
                    category !== "" ||
                    priority !== "" ||
                    status !== "" ||
                    deadline !== "";

                showFilterTableMessage(
                    hasFilters
                        ? "No tasks match the selected filters."
                        : "No tasks yet. Click + Add Task to create one."
                );

                showFilterMessage("", false);
                return;
            }

            // Reuse the renderer from index.html.
            // This keeps the Update and Delete buttons.
            document.getElementById("task-list").replaceChildren();

            response.forEach(function (task) {
                appendTask(task);
            });

            showFilterMessage(
                "Showing " + response.length + " task(s).",
                false
            );
        } else if (request.status === 404) {
            showFilterTableMessage(
                response.message ||
                "No tasks match the selected filters."
            );

            showFilterMessage("", false);
        } else {
            showFilterMessage(
                response.message || "Unable to retrieve tasks.",
                true
            );
        }
    };

    request.onerror = function () {
        if (currentFilterRequest !== request) {
            return;
        }

        currentFilterRequest = null;

        showFilterMessage(
            "Unable to connect to the server.",
            true
        );
    };

    request.send();
}

function resetFilters() {
    document.getElementById("filter-category").value = "";
    document.getElementById("filter-priority").value = "";
    document.getElementById("filter-status").value = "";
    document.getElementById("filter-deadline").value = "";
    document.getElementById("sort-by").value = "";

    retrieveTasks();
}

var filterControlIds = [
    "filter-category",
    "filter-priority",
    "filter-status",
    "filter-deadline",
    "sort-by"
];

filterControlIds.forEach(function (id) {
    document.getElementById(id).addEventListener(
        "change",
        retrieveTasks
    );
});

document.getElementById("reset-filters-button").addEventListener(
    "click",
    resetFilters
);

document.addEventListener(
    "taskmate:task-created",
    retrieveTasks
);